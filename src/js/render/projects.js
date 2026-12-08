/**
 * Valida os projetos de data/projects.local.json e monta os cards em HTML.
 * Roda no build (plugin em vite.config.js), então os cards já saem prontos no HTML.
 * Projeto inválido é ignorado com aviso no terminal, sem quebrar o build.
 */

import { escapeHtml, PLACEHOLDER } from './profile.js';
import { join } from 'node:path';
import { plotCover } from './cover.js';

export const TRACKS = {
  analytics: 'Análise de Dados',
  'data-science': 'Ciência de Dados',
};

export const STATUS = {
  'in-progress': { label: 'Em andamento', modifier: 'progress' },
  done: { label: 'Concluído', modifier: 'done' },
};

const REQUIRED = ['slug', 'title', 'track', 'status', 'question'];

/** Devolve a lista de erros do projeto (vazia = válido). */
export function validateProject(project) {
  if (typeof project !== 'object' || project === null) return ['não é um objeto'];

  const errors = REQUIRED.filter((key) => !project[key]).map((key) => `falta "${key}"`);

  // O slug vira nome de pasta e URL: só minúsculas, números e hífen
  if (project.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(project.slug)) {
    errors.push('"slug" deve ter só letras minúsculas, números e hífen (ex.: meu-projeto)');
  }
  if (project.track && !TRACKS[project.track]) {
    errors.push(`"track" deve ser ${Object.keys(TRACKS).join(' ou ')}`);
  }
  if (project.status && !STATUS[project.status]) {
    errors.push(`"status" deve ser ${Object.keys(STATUS).join(' ou ')}`);
  }
  if (project.stack !== undefined && !Array.isArray(project.stack)) {
    errors.push('"stack" deve ser uma lista');
  }
  return errors;
}

/** Filtra os válidos (avisando dos inválidos) e ordena por "order". */
export function loadProjects(list) {
  if (!Array.isArray(list)) {
    console.warn('[projetos] data/projects.local.json deve ser uma lista');
    return [];
  }
  return list
    .filter((project, i) => {
      const errors = validateProject(project);
      if (errors.length) {
        const name = project?.slug ?? `item ${i}`;
        console.warn(`[projetos] "${name}" ignorado: ${errors.join('; ')}`);
      }
      return errors.length === 0;
    })
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
}

// Miniaturas provisórias (decorativas), usadas enquanto o projeto não tem CSV em "cover.data".
const COVERS = {
  line: `
    <path class="cover__context" d="M0 14C60 40 100 66 160 78S260 90 300 92" />
    <path class="cover__highlight" d="M0 8C60 26 100 46 160 58S260 72 300 76" />`,
  bar: [10, 22, 30, 38, 46, 56, 64, 76]
    .map(
      (y, i) =>
        `<rect class="cover__bar${i === 0 ? '--highlight' : ''}" x="${4 + i * 38}" y="${y}" width="26" height="${98 - y}" />`,
    )
    .join(''),
  scatter: `
    <path class="cover__trend" d="M10 92L290 8" />
    ${[
      [40, 80],
      [70, 76],
      [100, 62],
      [130, 58],
      [160, 44],
      [190, 48],
      [220, 30],
      [250, 26],
      [280, 14],
    ]
      .map(([cx, cy]) => `<circle class="cover__dot" cx="${cx}" cy="${cy}" r="4" />`)
      .join('')}`,
};

function cover(project, dataDir) {
  const svg =
    plotCover(project, join(dataDir, project.slug)) ??
    `<svg viewBox="0 0 300 100" preserveAspectRatio="none">
        <path class="cover__axis" d="M0 98H300" />
        ${COVERS[project.cover?.type] ?? COVERS.line}
      </svg>`;
  return `
    <div class="card__cover" aria-hidden="true">
      ${svg}
    </div>`;
}

/** Caminho da página do case (o Vite troca %BASE_URL% pelo caminho base do site). */
export const caseUrl = (project) => `%BASE_URL%projetos/${encodeURIComponent(project.slug)}/`;

/**
 * Texto de "finding"/"recommendation" ou o marcador de pendência.
 * Regra do CLAUDE.md: vazio em projeto em andamento mostra "[em andamento]";
 * vazio em projeto concluído mostra "[preencher]" (e avisa, se warn = true).
 */
export function fieldOrPending(project, key, warn = true) {
  if (project[key]) return escapeHtml(project[key]);
  if (project.status === 'in-progress') return '[em andamento]';
  if (warn) console.warn(`[projetos] "${project.slug}" está concluído, mas sem "${key}"`);
  return PLACEHOLDER;
}

function card(project, dataDir) {
  const status = STATUS[project.status];
  const statusText = project.progress
    ? `${status.label} · ${escapeHtml(project.progress)}`
    : status.label;
  const text = [project.question, project.summary].filter(Boolean).map(escapeHtml).join(' ');
  const stack = (project.stack ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  return `
    <article class="card" data-track="${project.track}">
      ${cover(project, dataDir)}
      <div class="card__body">
        <div class="card__meta">
          <span class="status-chip status-chip--neutral">${TRACKS[project.track]}</span>
          <span class="status-chip status-chip--${status.modifier}">${statusText}</span>
        </div>
        <h3 class="card__title">${escapeHtml(project.title)}</h3>
        <p class="card__text">${text}</p>
        <p class="card__finding"><strong>Achado principal:</strong> ${fieldOrPending(project, 'finding')}</p>
        ${stack ? `<ul class="card__stack">${stack}</ul>` : ''}
        <p class="card__actions">
          <a href="${caseUrl(project)}">Ler case<span class="visually-hidden">: ${escapeHtml(project.title)}</span> <span aria-hidden="true">→</span></a>
          ${project.links?.repo ? `<a class="card__secondary" href="${escapeHtml(project.links.repo)}">Repositório<span class="visually-hidden"> de ${escapeHtml(project.title)}</span></a>` : ''}
        </p>
      </div>
    </article>`;
}

/**
 * Abas Todos / Análise / Ciência de Dados (padrão "tabs" da WAI-ARIA).
 * Saem com "hidden": sem JS, todos os cards ficam visíveis e não sobra botão sem ação.
 * Só aparecem se houver projetos de mais de uma trilha.
 */
function filter(list) {
  const tracks = Object.keys(TRACKS).filter((track) => list.some((p) => p.track === track));
  if (tracks.length < 2) return '';

  const tabs = [['all', 'Todos'], ...tracks.map((track) => [track, TRACKS[track]])].map(
    ([value, label], i) => `
      <button type="button" class="filter__tab" role="tab" id="filtro-${value}"
        aria-selected="${i === 0}" aria-controls="lista-projetos" tabindex="${i === 0 ? 0 : -1}"
        data-filter="${value}">${label}</button>`,
  );
  return `<div class="filter" role="tablist" aria-label="Filtrar projetos por trilha" hidden>${tabs.join('')}</div>`;
}

/**
 * Bloco <!-- render:projects --> do index.html.
 * dataDir: pasta com os dados de cada projeto (data/projects/<slug>/).
 */
export function projects(list, dataDir) {
  if (list.length === 0) {
    return '<p class="card__text">Nenhum projeto publicado ainda.</p>';
  }
  const html = `
    ${filter(list)}
    <div class="cards" id="lista-projetos">${list.map((p) => card(p, dataDir)).join('')}</div>`;
  // Tira espaços no fim das linhas que os templates deixam (html-validate reclama)
  return html.trim().replace(/[ \t]+$/gm, '');
}
