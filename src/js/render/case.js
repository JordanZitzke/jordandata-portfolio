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
import { escapeHtml } from './profile.js';
import { caseUrl, fieldOrPending, STATUS_CLASS, statusText } from './projects.js';
import { renderChart } from './chart.js';
import { isSafeUrl } from './paths.js';
import { STRINGS } from './i18n.js';

// O título do projeto é o único <h1>; títulos do Markdown começam no <h2>
const marked = new Marked({
  walkTokens(token) {
    if (token.type === 'heading' && token.depth === 1) token.depth = 2;
  },
});

/** Esqueleto PACE com "[preencher]", para projeto ainda sem texto do case. */
const skeleton = (lang) =>
  STRINGS[lang].skeleton
    .map(([title, hint]) => `## ${title}\n\n${STRINGS[lang].placeholder} ${hint}\n`)
    .join('\n');

const LINKS = ['repo', 'dashboard', 'api'];
const LINK_LABEL = { repo: 'linkRepo', dashboard: 'linkDashboard', api: 'linkApi' };

const formatDate = (iso, lang) => {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(STRINGS[lang].locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
        date,
      );
};

function hero(project, lang) {
  const t = STRINGS[lang];
  const stack = (project.stack ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  const links = LINKS.filter((key) => isSafeUrl(project.links?.[key]))
    .map(
      (key, i) =>
        `<a class="btn ${i === 0 ? 'btn--primary' : 'btn--secondary'}" href="${escapeHtml(project.links[key])}">${t[LINK_LABEL[key]]}</a>`,
    )
    .join('');
  const updated = project.updated && formatDate(project.updated, lang);

  return `
    <header class="case-hero">
      <div class="container flow">
        <p><a class="case-back" href="${t.home}#projetos"><span aria-hidden="true">←</span> ${t.allProjects}</a></p>
        <p class="section-label">${t.tracks[project.track]}</p>
        <h1 class="case-hero__title">${escapeHtml(project.title)}</h1>
        <p class="case-hero__question">${escapeHtml(project.question)}</p>
        <div class="card__meta">
          <span class="status-chip status-chip--${STATUS_CLASS[project.status]}">${statusText(project, lang)}</span>
          ${updated ? `<span class="case-hero__date">${t.updatedOn} <time datetime="${escapeHtml(project.updated)}">${updated}</time></span>` : ''}
        </div>
        ${stack ? `<h2 class="visually-hidden">${t.toolsUsed}</h2><ul class="card__stack">${stack}</ul>` : ''}
        ${links ? `<p class="btn-row">${links}</p>` : ''}
      </div>
    </header>`;
}

function summary(project, lang) {
  const t = STRINGS[lang];
  return `
    <section class="section section--surface" aria-label="${t.caseSummary}">
      <div class="container case-summary">
        <div class="case-summary__item">
          <h2 class="case-summary__label">${t.finding}</h2>
          <p class="case-summary__text">${fieldOrPending(project, 'finding', lang, false)}</p>
        </div>
        <div class="case-summary__item">
          <h2 class="case-summary__label">${t.recommendation}</h2>
          <p class="case-summary__text">${fieldOrPending(project, 'recommendation', lang, false)}</p>
        </div>
      </div>
    </section>`;
}

function body(project, dir, lang) {
  const t = STRINGS[lang];
  const name = `case.${lang}.md`;
  const file = join(dir, name);
  const hasText = existsSync(file);
  let markdown = hasText ? readFileSync(file, 'utf8') : skeleton(lang);
  if (!hasText) {
    console.warn(`[case] "${project.slug}" sem ${name}: usando o esqueleto PACE`);
    // Em inglês sem case.en.md, mas com o texto em português: aponta para ele
    if (lang === 'en' && existsSync(join(dir, 'case.pt.md'))) {
      markdown = `${t.otherLangNote} [${project.title}](${caseUrl(project, 'pt')}).\n\n${markdown}`;
    }
  }

  const charts = new Map(
    (project.charts ?? []).map((chart) => [chart.id, renderChart(chart, dir, project.slug, lang)]),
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
  if (rest.length) html += `<h2>${t.charts}</h2>${rest.join('')}`;

  return `
    <section class="section">
      <div class="container">
        <div class="case-body">${html}</div>
      </div>
    </section>`;
}

/** HTML do <main> da página do case, no idioma pedido. dir = pasta de dados do projeto. */
export function renderCase(project, dir, lang = 'pt') {
  return `<article>${hero(project, lang)}${summary(project, lang)}${body(project, dir, lang)}</article>`;
}
