/**
 * Conteúdo da página de case (/projetos/<slug>/), gerado no build.
 * O texto vem de data/projects/<slug>/case.pt.md (Markdown, estrutura PACE).
 * Sem o arquivo, a página mostra o esqueleto PACE com "[preencher]".
 *
 * Gráficos: no Markdown, uma linha <!-- chart:<id> --> coloca o gráfico ali.
 * Gráficos não citados no texto entram no fim, na seção "Gráficos".
 *
 * O Markdown vem dos repositórios do próprio autor (conteúdo confiável),
 * por isso o HTML dele não é filtrado.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked } from 'marked';
import { escapeHtml, PLACEHOLDER } from './profile.js';
import { fieldOrPending, STATUS, TRACKS } from './projects.js';
import { renderChart } from './chart.js';
import { isSafeUrl } from './paths.js';

// O título do projeto é o único <h1>; títulos do Markdown começam no <h2>
const marked = new Marked({
  walkTokens(token) {
    if (token.type === 'heading' && token.depth === 1) token.depth = 2;
  },
});

const SKELETON = `
## Plan · Problema e pergunta de negócio

${PLACEHOLDER} Quem decide o quê com essa resposta.

## Analyze · Dados e limpeza

${PLACEHOLDER} Fonte, volume e problemas encontrados.

## Construct · Método e modelo

${PLACEHOLDER} Baseline, métrica escolhida e por quê.

## Execute · Achados, recomendação e próximos passos

${PLACEHOLDER} O que muda na decisão, limitações e próximos passos.
`;

const LINKS = [
  ['repo', 'Repositório no GitHub'],
  ['dashboard', 'Dashboard'],
  ['api', 'API'],
];

const formatDate = (iso) => {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
};

function hero(project) {
  const status = STATUS[project.status];
  const statusText = project.progress
    ? `${status.label} · ${escapeHtml(project.progress)}`
    : status.label;
  const stack = (project.stack ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  const links = LINKS.filter(([key]) => isSafeUrl(project.links?.[key]))
    .map(
      ([key, label], i) =>
        `<a class="btn ${i === 0 ? 'btn--primary' : 'btn--secondary'}" href="${escapeHtml(project.links[key])}">${label}</a>`,
    )
    .join('');
  const updated = project.updated && formatDate(project.updated);

  return `
    <header class="case-hero">
      <div class="container flow">
        <p><a class="case-back" href="%BASE_URL%#projetos"><span aria-hidden="true">←</span> Todos os projetos</a></p>
        <p class="section-label">${TRACKS[project.track]}</p>
        <h1 class="case-hero__title">${escapeHtml(project.title)}</h1>
        <p class="case-hero__question">${escapeHtml(project.question)}</p>
        <div class="card__meta">
          <span class="status-chip status-chip--${status.modifier}">${statusText}</span>
          ${updated ? `<span class="case-hero__date">Atualizado em <time datetime="${escapeHtml(project.updated)}">${updated}</time></span>` : ''}
        </div>
        ${stack ? `<h2 class="visually-hidden">Ferramentas usadas</h2><ul class="card__stack">${stack}</ul>` : ''}
        ${links ? `<p class="btn-row">${links}</p>` : ''}
      </div>
    </header>`;
}

function summary(project) {
  return `
    <section class="section section--surface" aria-label="Resumo do case">
      <div class="container case-summary">
        <div class="case-summary__item">
          <h2 class="case-summary__label">Achado principal</h2>
          <p class="case-summary__text">${fieldOrPending(project, 'finding', false)}</p>
        </div>
        <div class="case-summary__item">
          <h2 class="case-summary__label">Recomendação</h2>
          <p class="case-summary__text">${fieldOrPending(project, 'recommendation', false)}</p>
        </div>
      </div>
    </section>`;
}

function body(project, dir) {
  const file = join(dir, 'case.pt.md');
  const markdown = existsSync(file) ? readFileSync(file, 'utf8') : SKELETON;
  if (!existsSync(file))
    console.warn(`[case] "${project.slug}" sem case.pt.md: usando o esqueleto PACE`);

  const charts = new Map(
    (project.charts ?? []).map((chart) => [chart.id, renderChart(chart, dir, project.slug)]),
  );
  const used = new Set();

  let html = marked.parse(markdown).replace(/<!--\s*chart:([\w-]+)\s*-->/g, (match, id) => {
    if (!charts.has(id)) {
      console.warn(`[case] "${project.slug}" cita o gráfico "${id}", que não existe em "charts"`);
      return '';
    }
    used.add(id);
    return charts.get(id) ?? '';
  });

  const rest = [...charts]
    .filter(([id, chart]) => chart && !used.has(id))
    .map(([, chart]) => chart);
  if (rest.length) html += `<h2>Gráficos</h2>${rest.join('')}`;

  return `
    <section class="section">
      <div class="container">
        <div class="case-body">${html}</div>
      </div>
    </section>`;
}

/** HTML do <main> da página do case. dir = data/projects/<slug>/ */
export function renderCase(project, dir) {
  return `<article>${hero(project)}${summary(project)}${body(project, dir)}</article>`;
}
