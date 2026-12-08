/**
 * Idiomas do site: PT-BR (padrão, em /) e EN (em /en/).
 *
 * - STRINGS: textos de interface (nav, botões, rótulos). Nas partials e páginas, viram {{t.chave}}.
 * - localize(): aplica o bloco "en" de um objeto (profile.json, projeto) por cima do original.
 *   Listas são casadas pela posição; listas com "id" (ex.: charts) são casadas pelo id.
 *   O que não tiver tradução continua em português.
 */

export const LANGS = ['pt', 'en'];

export const STRINGS = {
  pt: {
    htmlLang: 'pt-BR',
    locale: 'pt-BR',
    ogLocale: 'pt_BR',
    home: '%BASE_URL%',
    navAria: 'Seções',
    navProjects: 'Projetos',
    navSkills: 'Habilidades',
    navExperience: 'Experiência',
    navContact: 'Contato',
    logoAria: 'jordandata, página inicial',
    cvShort: 'Baixar CV',
    cvLong: 'Baixar CV (PDF)',
    langSwitchShort: 'EN',
    langSwitchLabel: 'EN — English version',
    altLang: 'en',
    contactTitle: 'Tem um problema que os dados podem responder?',
    footerMade: 'Feito com HTML, CSS, JS e GSAP',
    footerCode: 'código no GitHub',
    ogImageAlt: 'jordandata: Transformo dados brutos em decisões que dá para defender.',
    tracks: { analytics: 'Análise de Dados', 'data-science': 'Ciência de Dados' },
    status: { 'in-progress': 'Em andamento', done: 'Concluído' },
    all: 'Todos',
    filterAria: 'Filtrar projetos por trilha',
    noProjects: 'Nenhum projeto publicado ainda.',
    finding: 'Achado principal',
    recommendation: 'Recomendação',
    inProgress: '[em andamento]',
    placeholder: '[preencher]',
    readCase: 'Ler case',
    repo: 'Repositório',
    repoOf: 'de',
    allProjects: 'Todos os projetos',
    toolsUsed: 'Ferramentas usadas',
    updatedOn: 'Atualizado em',
    caseSummary: 'Resumo do case',
    linkRepo: 'Repositório no GitHub',
    linkDashboard: 'Dashboard',
    linkApi: 'API',
    charts: 'Gráficos',
    source: 'Fonte',
    seeTable: 'Ver dados em tabela',
    chartKinds: {
      barX: 'Gráfico de barras horizontais',
      barY: 'Gráfico de barras',
      line: 'Gráfico de linha',
      scatter: 'Gráfico de dispersão',
    },
    chartAria: (n) => `${n} pontos; os valores estão na tabela logo abaixo.`,
    otherLangNote: '',
    skeleton: [
      ['Plan · Problema e pergunta de negócio', 'Quem decide o quê com essa resposta.'],
      ['Analyze · Dados e limpeza', 'Fonte, volume e problemas encontrados.'],
      ['Construct · Método e modelo', 'Baseline, métrica escolhida e por quê.'],
      [
        'Execute · Achados, recomendação e próximos passos',
        'O que muda na decisão, limitações e próximos passos.',
      ],
    ],
  },
  en: {
    htmlLang: 'en',
    locale: 'en-US',
    ogLocale: 'en_US',
    home: '%BASE_URL%en/',
    navAria: 'Sections',
    navProjects: 'Projects',
    navSkills: 'Skills',
    navExperience: 'Experience',
    navContact: 'Contact',
    logoAria: 'jordandata, home page',
    cvShort: 'Download CV',
    cvLong: 'Download CV (PDF)',
    langSwitchShort: 'PT',
    langSwitchLabel: 'PT — versão em português',
    altLang: 'pt-BR',
    contactTitle: 'Got a problem that data can answer?',
    footerMade: 'Built with HTML, CSS, JS and GSAP',
    footerCode: 'source on GitHub',
    ogImageAlt: 'jordandata: turning raw data into decisions you can defend.',
    tracks: { analytics: 'Data Analytics', 'data-science': 'Data Science' },
    status: { 'in-progress': 'In progress', done: 'Completed' },
    all: 'All',
    filterAria: 'Filter projects by track',
    noProjects: 'No projects published yet.',
    finding: 'Key finding',
    recommendation: 'Recommendation',
    inProgress: '[in progress]',
    placeholder: '[to be added]',
    readCase: 'Read case',
    repo: 'Repository',
    repoOf: 'of',
    allProjects: 'All projects',
    toolsUsed: 'Tools used',
    updatedOn: 'Updated on',
    caseSummary: 'Case summary',
    linkRepo: 'GitHub repository',
    linkDashboard: 'Dashboard',
    linkApi: 'API',
    charts: 'Charts',
    source: 'Source',
    seeTable: 'View data as a table',
    chartKinds: {
      barX: 'Horizontal bar chart',
      barY: 'Bar chart',
      line: 'Line chart',
      scatter: 'Scatter plot',
    },
    chartAria: (n) => `${n} data points; the values are in the table below.`,
    otherLangNote: 'The full write-up of this case is available in Portuguese:',
    skeleton: [
      ['Plan · Problem and business question', 'Who decides what with this answer.'],
      ['Analyze · Data and cleaning', 'Source, volume and issues found.'],
      ['Construct · Method and model', 'Baseline, chosen metric and why.'],
      [
        'Execute · Findings, recommendation and next steps',
        'What changes in the decision, limitations and next steps.',
      ],
    ],
  },
};

/** Idioma da página pelo <html lang>. */
export const langOf = (html) => (/<html[^>]*\blang="en/i.test(html) ? 'en' : 'pt');

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function merge(base, over) {
  if (over === undefined || over === null || over === '') return base;
  if (Array.isArray(base) && Array.isArray(over)) {
    const byId = base.every((item) => isObject(item) && 'id' in item);
    return base.map((item, i) => {
      const match = byId ? over.find((o) => isObject(o) && o.id === item.id) : over[i];
      return merge(item, match);
    });
  }
  if (isObject(base) && isObject(over)) {
    const out = { ...base };
    for (const [key, value] of Object.entries(over)) out[key] = merge(base[key], value);
    return out;
  }
  return over;
}

/** Objeto no idioma pedido: em "en", o bloco "en" por cima do original. Remove o bloco "en". */
export function localize(obj, lang) {
  if (!isObject(obj)) return obj;
  const { en, ...base } = obj;
  return lang === 'en' && isObject(en) ? merge(base, en) : base;
}
