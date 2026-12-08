/**
 * Etapa 7: traz os projetos dos repositórios do GitHub com o tópico "portfolio".
 *
 * Para cada repositório público do usuário (de links.github no profile.json):
 * 1. baixa portfolio/portfolio.json e valida (inválido = ignorado com aviso);
 * 2. baixa portfolio/case.pt.md (opcional) e os arquivos de dados citados em
 *    "cover.data" e "charts[].data" (só caminhos simples dentro de portfolio/);
 * 3. salva tudo em data/generated/ (ignorado pelo git).
 *
 * Nunca quebra o deploy: se a API falhar, sai com aviso e o site usa
 * data/projects.local.json. Projeto do GitHub substitui o local de mesmo slug.
 *
 * Uso: npm run sync   (no deploy, com GITHUB_TOKEN para ter mais limite de API)
 */

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { validateProject } from '../src/js/render/projects.js';
import { isSafePath } from '../src/js/render/paths.js';
import { paths } from './build-cases.mjs';

const API = process.env.GITHUB_API_URL ?? 'https://api.github.com';
const RAW = process.env.SYNC_RAW_URL ?? 'https://raw.githubusercontent.com';
const TOKEN = process.env.GITHUB_TOKEN;
const MAX_FILE = 2 * 1024 * 1024; // 2 MB por arquivo

const outDir = dirname(paths.generated);
const tmpDir = `${outDir}.tmp`;

const log = (msg) => console.log(`[sync] ${msg}`);
const warn = (msg) => console.warn(`[sync] ${msg}`);

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'jordandata-portfolio-sync',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function getText(url, { optional = false } = {}) {
  const res = await fetch(url, { headers: url.startsWith(API) ? headers : {} });
  if (res.status === 404 && optional) return null;
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  const length = Number(res.headers.get('content-length') ?? 0);
  if (length > MAX_FILE) throw new Error(`arquivo grande demais (${length} bytes): ${url}`);
  const text = await res.text();
  if (text.length > MAX_FILE) throw new Error(`arquivo grande demais: ${url}`);
  return text;
}

function githubUser() {
  const profile = JSON.parse(readFileSync(paths.profile, 'utf8'));
  const user = new URL(profile.links?.github ?? '').pathname.split('/').filter(Boolean)[0];
  if (!user) throw new Error('links.github do profile.json não tem o usuário');
  return user;
}

async function findRepos(user) {
  const q = encodeURIComponent(`user:${user} topic:portfolio is:public`);
  const data = JSON.parse(await getText(`${API}/search/repositories?q=${q}&per_page=100`));
  return data.items ?? [];
}

/** Baixa e valida um repositório. Devolve o projeto ou null (com aviso). */
async function syncRepo(repo) {
  const base = `${RAW}/${repo.full_name}/${repo.default_branch}/portfolio`;
  const name = repo.full_name;

  let project;
  try {
    project = JSON.parse(await getText(`${base}/portfolio.json`));
  } catch (error) {
    warn(`${name} ignorado: sem portfolio/portfolio.json válido (${error.message})`);
    return null;
  }

  const errors = validateProject(project);
  if (errors.length) {
    warn(`${name} ignorado: ${errors.join('; ')}`);
    return null;
  }

  // Padrões vindos do próprio repositório
  project.links = { ...project.links, repo: project.links?.repo || repo.html_url };
  project.updated ||= repo.pushed_at?.slice(0, 10);

  const dir = join(tmpDir, 'projects', project.slug);
  mkdirSync(dir, { recursive: true });

  const caseText = await getText(`${base}/case.pt.md`, { optional: true }).catch((error) => {
    warn(`${name}: case.pt.md não baixado (${error.message})`);
    return null;
  });
  if (caseText !== null) writeFileSync(join(dir, 'case.pt.md'), caseText);

  const files = new Set(
    [project.cover?.data, ...(project.charts ?? []).map((chart) => chart?.data)].filter(Boolean),
  );
  for (const file of files) {
    if (!isSafePath(file)) {
      warn(`${name}: caminho recusado "${file}" (use algo como charts/arquivo.csv)`);
      continue;
    }
    try {
      const text = await getText(`${base}/${file}`);
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    } catch (error) {
      warn(`${name}: ${file} não baixado (${error.message})`);
    }
  }

  log(`${name} → ${project.slug}`);
  return project;
}

async function main() {
  const user = githubUser();
  const repos = await findRepos(user);
  log(`${repos.length} repositório(s) de ${user} com o tópico "portfolio"`);

  rmSync(tmpDir, { recursive: true, force: true });
  mkdirSync(tmpDir, { recursive: true });

  const projects = [];
  for (const repo of repos) {
    const project = await syncRepo(repo);
    if (!project) continue;
    if (projects.some((p) => p.slug === project.slug)) {
      warn(`${repo.full_name} ignorado: slug "${project.slug}" repetido`);
      continue;
    }
    projects.push(project);
  }

  writeFileSync(join(tmpDir, 'projects.json'), `${JSON.stringify(projects, null, 2)}\n`);

  // Troca a pasta antiga pela nova só no fim, com tudo baixado
  rmSync(outDir, { recursive: true, force: true });
  renameSync(tmpDir, outDir);
  log(`${projects.length} projeto(s) salvos em data/generated/`);
}

try {
  await main();
} catch (error) {
  rmSync(tmpDir, { recursive: true, force: true });
  warn(
    `falhou (${error.message}); o build segue com o último sync salvo ou só com data/projects.local.json`,
  );
  // Sai com sucesso de propósito: o deploy continua com os projetos locais
}
