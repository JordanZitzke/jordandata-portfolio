import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, PLACEHOLDER, renderers } from './src/js/render/profile.js';
import { projects } from './src/js/render/projects.js';
import { buildCases, paths, readProjects } from './scripts/build-cases.mjs';
import { LANGS, langOf, localize, STRINGS } from './src/js/render/i18n.js';

const partialsDir = fileURLToPath(new URL('./src/templates/partials', import.meta.url));
const templatesDir = fileURLToPath(new URL('./src/templates', import.meta.url));

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

// Blocos <!-- render:nome -->: os do perfil + os cards de projetos
const blocks = {
  ...renderers,
  projects: (data) => projects(data.projects, data.lang),
};

/**
 * Monta as páginas HTML no build (e no dev), nesta ordem:
 * 1. <!-- include:nome --> vira src/templates/partials/nome.html (nav, contato, rodapé);
 * 2. <!-- render:nome --> vira o bloco gerado em src/js/render/ (perfil, projetos);
 * 3. {{caminho.no.json}} vira o valor do data/profile.json (ex.: {{links.github}}),
 *    {{t.chave}} vira o texto de interface do idioma (src/js/render/i18n.js) e
 *    {{page.*}} traz os endereços da página nos dois idiomas (hreflang, seletor PT/EN).
 * O idioma vem do <html lang> da página: "en" usa os blocos "en" dos JSONs.
 * Roda antes do Vite ("pre"), então %BASE_URL% nos blocos também é trocado.
 * Campo vazio ou ausente vira "[preencher]" e gera um aviso no terminal.
 */
function siteData() {
  return {
    name: 'site-data',
    configureServer(server) {
      const sources = [
        paths.profile,
        paths.projects,
        paths.projectsData,
        paths.generated,
        paths.generatedData,
        templatesDir,
      ];
      server.watcher.add(sources);
      server.watcher.on('all', (_event, file) => {
        if (!sources.some((source) => file.startsWith(source))) return;
        buildCases();
        server.ws.send({ type: 'full-reload' });
      });
    },
    // sitemap.xml e robots.txt com as páginas reais (home + um case por projeto)
    generateBundle() {
      const { siteUrl = '' } = readJson(paths.profile);
      const site = siteUrl.replace(/\/$/, '');
      const projectsList = readProjects();
      const pages = LANGS.flatMap((lang) => {
        const prefix = lang === 'pt' ? '' : `${lang}/`;
        return [
          { loc: `${site}/${prefix}` },
          ...projectsList.map((p) => ({
            loc: `${site}/${prefix}projetos/${p.slug}/`,
            lastmod: p.updated,
          })),
        ];
      });
      const urls = pages
        .map(({ loc, lastmod }) =>
          [
            '  <url>',
            `    <loc>${escapeHtml(loc)}</loc>`,
            /^\d{4}-\d{2}-\d{2}$/.test(lastmod ?? '') ? `    <lastmod>${lastmod}</lastmod>` : '',
            '  </url>',
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`,
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const lang = langOf(html);
        const raw = readJson(paths.profile);
        const site = (raw.siteUrl ?? '').replace(/\/$/, '');

        // Caminho da página sem o idioma: "" (home) ou "projetos/<slug>/"
        const path = (ctx.path ?? '/').replace(/index\.html$/, '').replace(/^\/(en\/)?/, '');
        const page = {
          ptUrl: `${site}/${path}`,
          enUrl: `${site}/en/${path}`,
          // Link do seletor de idioma: a mesma página no outro idioma
          altHref: lang === 'en' ? `%BASE_URL%${path}` : `%BASE_URL%en/${path}`,
        };

        const profile = {
          ...localize(raw, lang),
          projects: readProjects().map((p) => localize(p, lang)),
          year: new Date().getFullYear(),
          lang,
          t: STRINGS[lang],
          page,
        };

        return html
          .replace(/<!--\s*include:([\w-]+)\s*-->/g, (_, name) =>
            readFileSync(join(partialsDir, `${name}.html`), 'utf8').trimEnd(),
          )
          .replace(/<!--\s*render:(\w+)\s*-->/g, (match, name) => {
            const render = blocks[name];
            if (!render) {
              console.warn(`[profile] bloco "render:${name}" não existe`);
              return match;
            }
            return render(profile);
          })
          .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
            const value = path.split('.').reduce((obj, key) => obj?.[key], profile);
            if (value === undefined || value === '' || typeof value === 'object') {
              console.warn(`[profile] "${path}" está vazio em data/profile.json`);
              return PLACEHOLDER;
            }
            return escapeHtml(value);
          });
      },
    },
  };
}

export default defineConfig(() => {
  // Gera projetos/<slug>/ e en/projetos/<slug>/ antes de o Vite ler as entradas
  const cases = buildCases();

  return {
    // Caminho base do site: "/" no domínio próprio; no deploy, vem do GitHub Pages
    // (ex.: "/jordandata-portfolio/" enquanto o site está em <usuario>.github.io).
    base: process.env.BASE_PATH || '/',
    plugins: [siteData()],
    build: {
      rolldownOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          en: fileURLToPath(new URL('./en/index.html', import.meta.url)),
          ...cases,
        },
      },
    },
  };
});
