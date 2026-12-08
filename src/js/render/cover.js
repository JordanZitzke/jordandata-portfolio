/**
 * Miniaturas dos cards geradas com o Observable Plot, no build (Node).
 * O SVG sai pronto no HTML: zero JS no navegador e funciona sem JS.
 *
 * O projeto declara a miniatura em "cover":
 *   { "type": "line" | "bar" | "scatter", "data": "charts/cover.csv",
 *     "x": "coluna", "y": "coluna", "z": "coluna (opcional, só line)", "highlight": "valor" }
 * O CSV fica em data/projects/<slug>/<data>.
 * Sem "cover.data", ou se algo falhar, quem chama usa o desenho provisório.
 */

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';
import { isSafePath } from './paths.js';

const { document } = new JSDOM('').window;

// Mesmo quadro da área da miniatura no card (proporção ~ 312 × 124)
const WIDTH = 300;
const HEIGHT = 120;
const MARGIN = 6;

const C = {
  highlight: 'var(--chart-highlight)',
  context: 'var(--chart-context)',
  soft: 'var(--chart-soft)',
  axis: 'var(--chart-axis)',
};

/** CSV simples: 1ª linha = cabeçalho; aceita campos entre aspas; números viram Number. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }

  const [header = [], ...body] = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  const keys = header.map((h) => h.trim());
  const toValue = (cell) => {
    const value = cell.trim();
    return value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value;
  };
  return body.map((r) => Object.fromEntries(keys.map((key, j) => [key, toValue(r[j] ?? '')])));
}

const MARKS = {
  line(data, { x, y, z, highlight }) {
    if (!z) return [Plot.lineY(data, { x, y, stroke: C.highlight, strokeWidth: 2.5 })];
    // Várias séries: a destacada em azul por cima, as outras em cinza
    const isHighlight = (d) => String(d[z]) === String(highlight);
    return [
      Plot.lineY(
        data.filter((d) => !isHighlight(d)),
        { x, y, z, stroke: C.context, strokeWidth: 2 },
      ),
      Plot.lineY(data.filter(isHighlight), { x, y, stroke: C.highlight, strokeWidth: 2.5 }),
    ];
  },

  bar(data, { x, y, highlight }) {
    return [
      Plot.barY(data, {
        x,
        y,
        fill: (d) => (String(d[x]) === String(highlight) ? C.highlight : C.soft),
      }),
    ];
  },

  scatter(data, { x, y }) {
    return [
      Plot.linearRegressionY(data, { x, y, stroke: C.context, strokeDasharray: '4 4', ci: 0 }),
      Plot.dot(data, { x, y, fill: C.highlight, r: 3.5 }),
    ];
  },
};

/** Valida a configuração e lê o CSV. Devolve { data } ou { error }. */
function load(cover, dir) {
  if (!MARKS[cover.type])
    return { error: `"cover.type" deve ser ${Object.keys(MARKS).join(', ')}` };
  if (!cover.x || !cover.y) return { error: '"cover" precisa de "x" e "y"' };

  if (!isSafePath(cover.data))
    return { error: `caminho recusado "${cover.data}" (use algo como charts/arquivo.csv)` };
  const file = join(dir, cover.data);
  if (!existsSync(file)) return { error: `arquivo não encontrado: ${file}` };

  const data = parseCsv(readFileSync(file, 'utf8'));
  if (data.length === 0) return { error: `${file} está vazio` };

  const missing = [cover.x, cover.y, cover.z].filter((col) => col && !(col in data[0]));
  if (missing.length) return { error: `coluna(s) ${missing.join(', ')} não existem em ${file}` };

  return { data };
}

/**
 * Gera o <svg> da miniatura. Devolve null se o projeto não tem dados
 * (ou se deu erro, com aviso no terminal).
 */
export function plotCover(project, dir) {
  const cover = project.cover;
  if (!cover?.data) return null;

  const { data, error } = load(cover, dir);
  if (error) {
    console.warn(`[projetos] miniatura de "${project.slug}" ignorada: ${error}`);
    return null;
  }

  const svg = Plot.plot({
    document,
    width: WIDTH,
    height: HEIGHT,
    margin: MARGIN,
    axis: null,
    x: cover.type === 'bar' ? { padding: 0.25, domain: data.map((d) => d[cover.x]) } : {},
    y: { zero: cover.type === 'bar' },
    marks: [...MARKS[cover.type](data, cover), Plot.frame({ anchor: 'bottom', stroke: C.axis })],
  });

  // Tira o estilo padrão do Plot: o tamanho vem do card.css e não há texto na miniatura
  svg.removeAttribute('style');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('class');
  svg.querySelector('style')?.remove();

  return svg.outerHTML;
}
