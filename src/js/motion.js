/**
 * Animações do site (GSAP + ScrollTrigger). Tudo de animação fica aqui.
 *
 * Regras (CLAUDE.md, seção Animações, opção D do mockup):
 * - Abertura: título e texto sobem com fade (y: 24, 0,8s, power3.out, stagger 0,08).
 * - Seções, ao entrar na tela (top 80%, uma vez só): label com fade (0,5s) →
 *   título sobe de dentro de uma máscara (yPercent: 105, 0,9s, sem fade) →
 *   cards/linhas em cascata (y: 24, stagger 0,08).
 * - Gráficos: barras crescem e linhas desenham ao aparecer (≤ 1s).
 * - Melhoria progressiva: sem JS, o conteúdo já está visível. Com
 *   prefers-reduced-motion: reduce, nada é animado.
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EASE = 'power3.out';

// Itens que entram em cascata depois do título de cada seção
const ITEMS = [
  '.filter',
  '.cards > .card:not([hidden])',
  '.pace > li',
  '.chart',
  '.skills__group',
  '.trajectory > *',
  '.case-summary__item',
].join(', ');

/** Envolve o conteúdo do título numa máscara (overflow: hidden) e devolve o miolo que sobe. */
function mask(title) {
  const outer = document.createElement('span');
  const inner = document.createElement('span');
  outer.className = 'motion-mask';
  inner.className = 'motion-mask__inner';
  inner.append(...title.childNodes);
  outer.append(inner);
  title.append(outer);
  return inner;
}

/** Barras e linhas dos gráficos se desenham (≤ 1s). */
function drawCharts(scope, tl, at) {
  const bars = scope.querySelectorAll('.bars__bar');
  if (bars.length) {
    tl.from(
      bars,
      {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        ease: 'power2.out',
        stagger: 0.06,
      },
      at,
    );
    tl.from(
      scope.querySelectorAll('.bars__value'),
      { opacity: 0, duration: 0.3, stagger: 0.06 },
      `${at}+=0.5`,
    );
  }

  const columns = scope.querySelectorAll('.chart__plot [aria-label="bar"] rect');
  if (columns.length) {
    tl.from(
      columns,
      {
        scaleY: 0,
        transformOrigin: 'center bottom',
        duration: 0.9,
        ease: 'power2.out',
        stagger: 0.06,
      },
      at,
    );
  }

  const lines = scope.querySelectorAll('.chart__plot [aria-label="line"] path');
  lines.forEach((path) => {
    const length = path.getTotalLength();
    tl.fromTo(
      path,
      { strokeDasharray: length, strokeDashoffset: length },
      {
        strokeDashoffset: 0,
        duration: 1,
        ease: 'power2.inOut',
        clearProps: 'strokeDasharray,strokeDashoffset',
      },
      at,
    );
  });
}

function intro() {
  const hero = document.querySelector('.hero, .case-hero');
  if (!hero) return;
  const parts = hero.querySelectorAll(
    '.section-label, h1, .hero__lead, .btn-row, .hero__available, .facts, .case-back, .case-hero__question, .card__meta, .card__stack',
  );
  gsap.from(parts, { y: 24, opacity: 0, duration: 0.8, ease: EASE, stagger: 0.08 });
}

function sections() {
  document.querySelectorAll('main .section').forEach((section) => {
    const label = section.querySelector('.section-label');
    const title = section.querySelector('.section-head h2, .contact__title');
    const items = [...section.querySelectorAll(ITEMS)].filter((el) => !el.closest('.case-body'));
    const rest = section.matches('.contact')
      ? [...section.querySelectorAll('.contact__title ~ *')]
      : [];
    if (!label && !title && !items.length && !rest.length) return;

    const tl = gsap.timeline({
      defaults: { ease: EASE, duration: 0.8 },
      scrollTrigger: { trigger: section, start: 'top 80%', once: true },
    });
    if (label) tl.from(label, { opacity: 0, duration: 0.5 }, 0);
    if (title) tl.from(mask(title), { yPercent: 105, duration: 0.9 }, 0.1);
    if (items.length || rest.length) {
      tl.from([...items, ...rest], { y: 24, opacity: 0, stagger: 0.08 }, title ? 0.4 : 0);
    }
  });
}

/** Texto do case: cada bloco entra quando chega na tela (o texto pode ser longo). */
function caseBody() {
  const blocks = document.querySelectorAll('.case-body > *');
  if (!blocks.length) return;
  gsap.set(blocks, { y: 24, opacity: 0 });
  ScrollTrigger.batch(blocks, {
    start: 'top 85%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, ease: EASE, stagger: 0.08 }),
  });
}

/** Cada gráfico se desenha quando aparece. */
function charts() {
  document.querySelectorAll('.chart').forEach((chart) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: chart, start: 'top 75%', once: true } });
    drawCharts(chart, tl, 0.3);
  });
}

export function initMotion() {
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    intro();
    sections();
    caseBody();
    charts();
  });
}
