/**
 * Gera uma página por projeto: projetos/<slug>/index.html (pasta ignorada pelo git).
 * Usa src/templates/case.html + data/projects/<slug>/ (case.pt.md e charts/).
 * O Vite depois trata essas páginas como as outras: inclui nav/rodapé,
 * preenche {{...}} do profile.json e empacota CSS/JS.
 *
 * Roda sozinho no `npm run dev` e no `npm run build` (vite.config.js).
 * Para gerar à mão: node scripts/build-cases.mjs
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../src/js/render/profile.js';
import { loadProjects } from '../src/js/render/projects.js';
import { renderCase } from '../src/js/render/case.js';

const root = fileURLToPath(new URL('..', import.meta.url));

export const paths = {
  profile: join(root, 'data/profile.json'),
  projects: join(root, 'data/projects.local.json'),
  projectsData: join(root, 'data/projects'),
  template: join(root, 'src/templates/case.html'),
  output: join(root, 'projetos'),
};

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Gera as páginas e devolve { "case-<slug>": caminho } para o Vite usar como entradas. */
export function buildCases() {
  const profile = readJson(paths.profile);
  const projects = loadProjects(readJson(paths.projects));
  const template = readFileSync(paths.template, 'utf8');
  const site = (profile.siteUrl ?? '').replace(/\/$/, '');

  // Recria a pasta do zero para não sobrar página de projeto removido
  rmSync(paths.output, { recursive: true, force: true });

  const inputs = {};
  for (const project of projects) {
    const values = {
      pageTitle: `${project.title} — ${profile.shortName ?? profile.name}`,
      description: project.question,
      url: `${site}/projetos/${project.slug}/`,
    };
    const html = template
      .replace(/\{\{\s*case\.(\w+)\s*\}\}/g, (_, key) => escapeHtml(values[key] ?? ''))
      .replace('<!-- case:content -->', () =>
        renderCase(project, join(paths.projectsData, project.slug)).replace(/[ \t]+$/gm, ''),
      );

    const dir = join(paths.output, project.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    inputs[`case-${project.slug}`] = join(dir, 'index.html');
  }
  return inputs;
}

// Executado direto pelo terminal
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const inputs = buildCases();
  console.log(`[case] ${Object.keys(inputs).length} página(s) em projetos/`);
}
