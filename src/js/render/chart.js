/**
 * Componente de gráfico das páginas de case, gerado no build.
 * Segue as regras do CLAUDE.md:
 * título = conclusão; uma cor de destaque; rótulos direto nas séries;
 * números em pt-BR; role="img" + aria-label; tabela alternativa em <details>; fonte citada.
 *
 * Configuração (em "charts" do projeto):
 *   { "id", "title", "subtitle", "type": "barX" | "barY" | "line" | "scatter",
 *     "data": "charts/arquivo.csv", "x", "y", "z" (opcional, line),
 *     "highlight" (valor destacado), "format": "number" | "decimal1" | "decimal3" | "percent" | "brl", "source" }
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as Plot from '@observablehq/plot';
import { JSDOM } from 'jsdom';
import { isSafePath } from './paths.js';
import { escapeHtml } from './profile.js';
import { STRINGS } from './i18n.js';
import { parseCsv } from './cover.js';

const { document } = new JSDOM('').window;

const C = {
  highlight: 'var(--chart-highlight)',
  context: 'var(--chart-context)',
  axis: 'var(--chart-axis)',
};

const TYPES = ['barX', 'barY', 'line', 'scatter'];

const FORMAT_OPTIONS = {
  number: { maximumFractionDigits: 2 },
  // BLEU e afins: 1 casa fixa, para 71,0 não virar 71
  decimal1: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  // Métricas de modelo (R, RMSE): 3 casas fixas, para 0,604 não virar 0,6
  decimal3: { minimumFractionDigits: 3, maximumFractionDigits: 3 },
  percent: { style: 'percent', maximumFractionDigits: 1 },
  brl: { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 },
};

/** Formata número no padrão do idioma (pt: 0,31 · en: 0.31); texto passa direto. */
export const formatValue = (value, format = 'number', lang = 'pt') =>
  typeof value === 'number'
    ? new Intl.NumberFormat(
        STRINGS[lang].locale,
        FORMAT_OPTIONS[format] ?? FORMAT_OPTIONS.number,
      ).format(value)
    : String(value);

function readData(file) {
  const text = readFileSync(file, 'utf8');
  return file.endsWith('.json') ? JSON.parse(text) : parseCsv(text);
}

/** Valida e lê os dados. Devolve { data } ou { error }. */
function load(chart, dir) {
  if (!chart.id) return { error: 'falta "id"' };
  if (!TYPES.includes(chart.type)) return { error: `"type" deve ser ${TYPES.join(', ')}` };
  if (!chart.data || !chart.x || !chart.y) return { error: 'precisa de "data", "x" e "y"' };

  if (!isSafePath(chart.data))
    return { error: `caminho recusado "${chart.data}" (use algo como charts/arquivo.csv)` };
  const file = join(dir, chart.data);
  if (!existsSync(file)) return { error: `arquivo não encontrado: ${file}` };

  const data = readData(file);
  if (!Array.isArray(data) || data.length === 0) return { error: `${file} está vazio` };

  const missing = [chart.x, chart.y, chart.z].filter((col) => col && !(col in data[0]));
  if (missing.length) return { error: `coluna(s) ${missing.join(', ')} não existem em ${file}` };

  return { data };
}

const isHighlight = (value, chart) =>
  chart.highlight !== undefined && String(value) === String(chart.highlight);

/** Barras horizontais em HTML/CSS (mesmo componente do "Modelo de case" da home). */
function barsHtml(data, chart) {
  const { x, y, format } = chart;
  const max = Math.max(...data.map((d) => d[x]));
  const rows = data.map(
    (d) => `
      <li class="bars__row${isHighlight(d[y], chart) ? ' bars__row--highlight' : ''}">
        <span>${escapeHtml(d[y])}</span>
        <span class="bars__track">
          <span class="bars__bar" style="--v: ${d[x]}"></span>
          <span class="bars__value">${formatValue(d[x], format, chart.lang)}</span>
        </span>
      </li>`,
  );
  return `<ul class="bars" style="--max: ${max}">${rows.join('')}</ul>`;
}

/**
 * Eixo x: categorias na ordem do arquivo (barras); inteiros (ex.: anos) sem casas
 * decimais nem separador de milhar; outros números em pt-BR.
 */
function xScale(data, { x, type, lang }) {
  if (type === 'barY') return { label: null, padding: 0.25, domain: data.map((d) => d[x]) };

  const values = [...new Set(data.map((d) => d[x]))];
  const integers = values.every((v) => Number.isInteger(v));
  return {
    label: null,
    ...(integers && values.length <= 12 ? { ticks: values } : { ticks: 6 }),
    tickFormat: (v) =>
      typeof v !== 'number' ? String(v) : integers ? String(v) : formatValue(v, 'number', lang),
  };
}

/** Gráficos com o Observable Plot (SVG pronto; o <title> de cada marca vira tooltip nativo). */
function plotSvg(data, chart) {
  const { x, y, z, type, format } = chart;
  const fmt = (v) => formatValue(v, format, chart.lang);
  const tip = (d) => `${d[x]}: ${fmt(d[y])}${z ? ` (${d[z]})` : ''}`;
  // Linha de base no zero só nas barras (em linha/dispersão, o eixo começa perto dos dados)
  const marks =
    type === 'barY'
      ? [Plot.ruleY([0], { stroke: C.axis })]
      : [Plot.frame({ anchor: 'bottom', stroke: C.axis })];
  let marginRight = 16;

  if (type === 'barY') {
    marks.unshift(
      Plot.barY(data, {
        x,
        y,
        fill: (d) => (isHighlight(d[x], chart) ? C.highlight : C.context),
        title: tip,
      }),
    );
  }

  if (type === 'line') {
    const main = z ? data.filter((d) => isHighlight(d[z], chart)) : data;
    const others = z ? data.filter((d) => !isHighlight(d[z], chart)) : [];
    marks.push(
      Plot.lineY(others, { x, y, z, stroke: C.context, strokeWidth: 2 }),
      Plot.lineY(main, { x, y, stroke: C.highlight, strokeWidth: 2.5 }),
      Plot.dot(others, { x, y, r: 2.5, fill: C.context, title: tip }),
      Plot.dot(main, { x, y, r: 3, fill: C.highlight, title: tip }),
    );
    if (z) {
      // Rótulo direto no fim de cada série (em vez de legenda)
      marks.push(
        Plot.text(
          data,
          Plot.selectLast({
            x,
            y,
            z,
            text: z,
            dx: 8,
            textAnchor: 'start',
            fill: (d) => (isHighlight(d[z], chart) ? C.highlight : 'currentColor'),
          }),
        ),
      );
      marginRight = 96;
    }
  }

  if (type === 'scatter') {
    marks.push(
      Plot.linearRegressionY(data, { x, y, stroke: C.context, strokeDasharray: '4 4', ci: 0 }),
      Plot.dot(data, {
        x,
        y,
        r: 3.5,
        fill: (d) =>
          chart.highlight === undefined || isHighlight(d[x], chart) ? C.highlight : C.context,
        title: tip,
      }),
    );
  }

  const svg = Plot.plot({
    document,
    width: 640,
    height: 320,
    marginRight,
    marginLeft: 56,
    insetBottom: type === 'barY' ? 0 : 12,
    x: xScale(data, chart),
    y: { label: null, grid: false, ticks: 5, tickFormat: fmt, zero: type === 'barY' },
    marks,
  });

  // O estilo vem do chart.css (fonte mono, cor dos textos, largura fluida)
  svg.removeAttribute('style');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('class');
  svg.removeAttribute('font-family');
  svg.removeAttribute('font-size');
  svg.querySelector('style')?.remove();
  svg.setAttribute('aria-hidden', 'true');
  return svg.outerHTML;
}

function table(data, chart) {
  // barX: categoria em y e valor em x; nos outros, x é a categoria/eixo e y o valor
  const [category, value] = chart.type === 'barX' ? [chart.y, chart.x] : [chart.x, chart.y];
  const cols = [category, value, chart.z].filter(Boolean);
  const cell = (d, c) => (c === value ? formatValue(d[c], chart.format, chart.lang) : d[c]);

  const head = cols.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('');
  const body = data
    .map((d) => `<tr>${cols.map((c) => `<td>${escapeHtml(cell(d, c))}</td>`).join('')}</tr>`)
    .join('');
  return `
      <details class="chart__table">
        <summary>${STRINGS[chart.lang].seeTable}</summary>
        <table>
          <thead><tr>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
      </details>`;
}

function ariaLabel(data, chart) {
  const t = STRINGS[chart.lang];
  return `${t.chartKinds[chart.type]}: ${chart.title ?? ''}. ${t.chartAria(data.length)}`;
}

/** HTML completo do gráfico, ou null (com aviso) se a configuração/dados forem inválidos. */
export function renderChart(config, dir, slug, lang = 'pt') {
  const chart = { ...config, lang };
  const t = STRINGS[lang];
  const { data, error } = load(chart, dir);
  if (error) {
    console.warn(`[case] gráfico "${chart.id ?? '?'}" de "${slug}" ignorado: ${error}`);
    return null;
  }
  for (const key of ['title', 'source']) {
    if (!chart[key] && lang === 'pt') {
      console.warn(`[case] gráfico "${chart.id}" de "${slug}" sem "${key}"`);
    }
  }

  const viz = chart.type === 'barX' ? barsHtml(data, chart) : plotSvg(data, chart);

  return `
    <figure class="chart" id="grafico-${escapeHtml(chart.id)}">
      <figcaption>
        <p class="chart__title">${chart.title ? escapeHtml(chart.title) : t.placeholder}</p>
        ${chart.subtitle ? `<p class="chart__subtitle">${escapeHtml(chart.subtitle)}</p>` : ''}
      </figcaption>
      <div class="chart__plot" role="img" aria-label="${escapeHtml(ariaLabel(data, chart))}">
        ${viz}
      </div>
      <p class="chart__source">${t.source}: ${chart.source ? escapeHtml(chart.source) : t.placeholder}</p>
      ${table(data, chart)}
    </figure>`;
}
