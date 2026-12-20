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
import './styles/components/about.css';
import './styles/components/contact.css';
import './styles/components/case.css';
import './styles/components/motion.css';

import { initProjectFilter } from './js/project-filter.js';

initProjectFilter();

// Animações das seções (GSAP, ~45 KB): só animam o que o visitante ainda vai rolar até ver.
// Por isso o GSAP só é baixado na primeira interação (scroll, toque, tecla). Quem só lê o topo
// não gasta nada, e a página fica livre logo de cara. A abertura é em CSS (motion.css).
if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
  const start = () => {
    events.forEach((name) => window.removeEventListener(name, start));
    import('./js/motion.js').then((m) => m.initMotion());
  };
  events.forEach((name) => window.addEventListener(name, start, { passive: true }));
}
