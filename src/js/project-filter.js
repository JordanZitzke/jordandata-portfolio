/**
 * Filtro de projetos por trilha (Todos / Análise de Dados / Ciência de Dados).
 * Segue o padrão "tabs" da WAI-ARIA: Tab entra e sai do grupo,
 * ←/→ trocam de aba, Home/End vão para a primeira/última.
 * O HTML vem pronto do build; aqui só mostramos as abas e escondemos cards.
 */

export function initProjectFilter() {
  const tablist = document.querySelector('.filter[role="tablist"]');
  const panel = document.getElementById('lista-projetos');
  if (!tablist || !panel) return;

  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const cards = [...panel.querySelectorAll('.card')];

  function select(tab) {
    for (const t of tabs) {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    }
    const value = tab.dataset.filter;
    for (const card of cards) {
      card.hidden = value !== 'all' && card.dataset.track !== value;
    }
    panel.setAttribute('aria-labelledby', tab.id);
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tab);
  });

  tablist.addEventListener('keydown', (event) => {
    const current = tabs.indexOf(document.activeElement);
    if (current === -1) return;

    const last = tabs.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    tabs[next].focus();
    select(tabs[next]);
  });

  // Com JS ativo, a lista vira o painel das abas e o filtro aparece
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tabs[0].id);
  tablist.hidden = false;
}
