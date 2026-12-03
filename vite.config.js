import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const profilePath = fileURLToPath(new URL('./data/profile.json', import.meta.url));

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/**
 * Troca {{caminho.no.json}} no index.html pelo valor de data/profile.json.
 * Acontece no build, então o conteúdo já sai pronto no HTML (funciona sem JS).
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
      const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
      return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
        const value = path.split('.').reduce((obj, key) => obj?.[key], profile);
        if (value === undefined || value === '') {
          console.warn(`[profile] "${path}" está vazio em data/profile.json`);
          return '[preencher]';
        }
        return escapeHtml(value);
      });
    },
  };
}

export default defineConfig({
  plugins: [profileData()],
});
