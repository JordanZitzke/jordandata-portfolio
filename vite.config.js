import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, PLACEHOLDER, renderers } from './src/js/render/profile.js';
import { projects } from './src/js/render/projects.js';
import { buildCases, paths, readProjects } from './scripts/build-cases.mjs';

const partialsDir = fileURLToPath(new URL('./src/templates/partials', import.meta.url));
const templatesDir = fileURLToPath(new URL('./src/templates', import.meta.url));

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

// Blocos <!-- render:nome -->: os do perfil + os cards de projetos
const blocks = {
  ...renderers,
  projects: (data) => projects(data.projects),
};

/**
 * Monta as páginas HTML no build (e no dev), nesta ordem:
 * 1. <!-- include:nome --> vira src/templates/partials/nome.html (nav, contato, rodapé);
 * 2. <!-- render:nome --> vira o bloco gerado em src/js/render/ (perfil, projetos);
 * 3. {{caminho.no.json}} vira o valor do data/profile.json (ex.: {{links.github}}).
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
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const profile = {
          ...readJson(paths.profile),
          projects: readProjects(),
          year: new Date().getFullYear(),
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
            if (value === undefined || value === '') {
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
  // Gera projetos/<slug>/index.html antes de o Vite ler as entradas
  const cases = buildCases();

  return {
    // Caminho base do site: "/" no domínio próprio; no deploy, vem do GitHub Pages
    // (ex.: "/jordandata-portfolio/" enquanto o site está em <usuario>.github.io).
    base: process.env.BASE_PATH || '/',
    plugins: [siteData()],
    build: {
      rolldownOptions: {
        input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), ...cases },
      },
    },
  };
});
