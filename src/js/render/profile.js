/**
 * Funções puras que transformam listas do data/profile.json em HTML.
 * Rodam no build (plugin em vite.config.js), então o HTML já sai pronto.
 * Campo vazio vira "[preencher]" e gera um aviso no terminal.
 */

export const PLACEHOLDER = '[preencher]';

export const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const fill = (value, where) => {
  if (value === undefined || value === null || value === '') {
    console.warn(`[profile] "${where}" está vazio em data/profile.json`);
    return PLACEHOLDER;
  }
  return escapeHtml(value);
};

const list = (profile, key) => {
  const value = profile[key];
  if (!Array.isArray(value) || value.length === 0) {
    console.warn(`[profile] a lista "${key}" está vazia em data/profile.json`);
    return [];
  }
  return value;
};

// Link externo quando houver URL; senão, só o texto
const maybeLink = (html, url) =>
  url ? `<a href="${escapeHtml(url)}" rel="noopener">${html}</a>` : html;

function skills(profile) {
  const groups = list(profile, 'skills').map(
    (g, i) => `
      <li class="skills__group">
        <h3 class="skills__title">${fill(g.group, `skills.${i}.group`)}</h3>
        <ul class="skills__items">
          ${(g.items ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </li>`,
  );
  return `<ul class="skills">${groups.join('')}</ul>`;
}

function timeline(profile, key) {
  const items = list(profile, key).map(
    (e, i) => `
      <li class="timeline__item">
        <p class="timeline__period">${fill(e.period, `${key}.${i}.period`)}</p>
        <div>
          <h4 class="timeline__title">
            ${fill(e.title, `${key}.${i}.title`)} · ${fill(e.org, `${key}.${i}.org`)}
          </h4>
          <p class="timeline__text">${fill(e.text, `${key}.${i}.text`)}</p>
        </div>
      </li>`,
  );
  return `<ol class="timeline">${items.join('')}</ol>`;
}

function publications(profile) {
  const items = list(profile, 'publications').map((p, i) => {
    const title = maybeLink(fill(p.title, `publications.${i}.title`), p.url);
    const meta = `${fill(p.venue, `publications.${i}.venue`)} · ${fill(p.year, `publications.${i}.year`)}`;
    return `<li><span class="refs__name">${title}</span><span class="refs__meta">${meta}</span></li>`;
  });
  return `<ul class="refs">${items.join('')}</ul>`;
}

function certifications(profile) {
  const items = list(profile, 'certifications').map((c, i) => {
    const name = maybeLink(fill(c.name, `certifications.${i}.name`), c.url);
    const meta = `${fill(c.issuer, `certifications.${i}.issuer`)} · ${fill(c.year, `certifications.${i}.year`)}`;
    return `<li><span class="refs__name">${name}</span><span class="refs__meta">${meta}</span></li>`;
  });
  return `<ul class="refs">${items.join('')}</ul>`;
}

/** Blocos disponíveis para <!-- render:nome --> no index.html */
export const renderers = {
  skills,
  experience: (profile) => timeline(profile, 'experience'),
  education: (profile) => timeline(profile, 'education'),
  publications,
  certifications,
};
