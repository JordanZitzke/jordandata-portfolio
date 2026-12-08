import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components/button.css';
import './styles/components/status-chip.css';
import './styles/components/section-label.css';
import './styles/components/card.css';
import './styles/components/filter.css';
import './styles/components/nav.css';
import './styles/components/hero.css';
import './styles/components/case-model.css';
import './styles/components/chart.css';
import './styles/components/skills.css';
import './styles/components/trajectory.css';
import './styles/components/contact.css';
import './styles/components/case.css';
import './styles/components/motion.css';

import { initProjectFilter } from './js/project-filter.js';

initProjectFilter();

// Animações (GSAP, ~45 KB) só depois que a página carregou, e só se o sistema não pede
// movimento reduzido: o conteúdo aparece primeiro e o JS inicial fica pequeno.
if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const loadMotion = () => import('./js/motion.js').then((m) => m.initMotion());
  if (document.readyState === 'complete') loadMotion();
  else window.addEventListener('load', loadMotion, { once: true });
}
