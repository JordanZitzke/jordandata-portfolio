import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { escapeHtml, PLACEHOLDER, renderers } from './src/js/render/profile.js';
import { loadProjects, projects } from './src/js/render/projects.js';

const profilePath = fileURLToPath(new URL('./data/profile.json', import.meta.url));
const projectsPath = fileURLToPath(new URL('./data/projects.local.json', import.meta.url));
const projectsDataDir = fileURLToPath(new URL('./data/projects', import.meta.url));
const watched = [profilePath, projectsPath];

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

// Blocos <!-- render:nome --> do index.html: os do perfil + os cards de projetos
const blocks = {
  ...renderers,
  projects: (data) => projects(data.projects, projectsDataDir),
};

/**
 * Preenche o index.html com data/profile.json e data/projects.local.json, no build:
 * - {{caminho.no.json}} vira o valor do campo (ex.: {{links.github}});
 * - <!-- render:nome --> vira o bloco HTML gerado em src/js/render/ (profile.js, projects.js).
 * O conteúdo já sai pronto no HTML (funciona sem JS).
 * Campo vazio ou ausente vira "[preencher]" e gera um aviso no terminal.
 */
function profileData() {
  return {
    name: 'profile-data',
    configureServer(server) {
      server.watcher.add([...watched, projectsDataDir]);
      server.watcher.on('all', (_event, file) => {
        if (watched.includes(file) || file.startsWith(projectsDataDir)) {
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
    transformIndexHtml(html) {
      const profile = {
        ...readJson(profilePath),
        projects: loadProjects(readJson(projectsPath)),
        year: new Date().getFullYear(),
      };

      return html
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
  };
}

export default defineConfig({
  // Caminho base do site: "/" no domínio próprio; no deploy, vem do GitHub Pages
  // (ex.: "/jordandata-portfolio/" enquanto o site está em <usuario>.github.io).
  base: process.env.BASE_PATH || '/',
  plugins: [profileData()],
});
