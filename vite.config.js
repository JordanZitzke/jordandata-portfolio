import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { escapeHtml, PLACEHOLDER, renderers } from './src/js/render/profile.js';

const profilePath = fileURLToPath(new URL('./data/profile.json', import.meta.url));

/**
 * Preenche o index.html com data/profile.json, no build:
 * - {{caminho.no.json}} vira o valor do campo (ex.: {{links.github}});
 * - <!-- render:nome --> vira o bloco HTML gerado em src/js/render/profile.js.
 * O conteúdo já sai pronto no HTML (funciona sem JS).
 * Campo vazio ou ausente vira "[preencher]" e gera um aviso no terminal.
 */
function profileData() {
  return {
    name: 'profile-data',
    configureServer(server) {
      server.watcher.add(profilePath);
      server.watcher.on('change', (file) => {
        if (file === profilePath) server.ws.send({ type: 'full-reload' });
      });
    },
    transformIndexHtml(html) {
      const profile = {
        ...JSON.parse(readFileSync(profilePath, 'utf8')),
        year: new Date().getFullYear(),
      };

      return html
        .replace(/<!--\s*render:(\w+)\s*-->/g, (match, name) => {
          const render = renderers[name];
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
