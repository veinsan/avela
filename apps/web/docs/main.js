// Avela landing.
//   Lenis         smooth scroll (driven by the GSAP ticker so both share one clock)
//   GSAP + ScrollTrigger   scroll-linked work: hero intro, parallax, headline word reveal, counters, diagram, progress
//   Motion        card entrance (inView) and hover / press feedback
// All three are self-hosted in /assets/vendor. With reduced motion, or if any library is missing, the page stays
// static and fully visible.

// Change this one value when the release APK has its final URL.
const APK_URL = 'https://github.com/veinsan/avela/releases/latest';

const root = document.documentElement;

document.querySelectorAll('[data-apk]').forEach((a) => {
  a.href = APK_URL;
  a.target = '_blank';
  a.rel = 'noopener';
});

/* ---------- Nav (works without any library) ---------- */
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav__toggle');
const menu = document.getElementById('menu');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- Motion layer ---------- */
function startMotion() {
  const { gsap, ScrollTrigger, Lenis, Motion } = window;
  if (!root.classList.contains('anim')) return; // reduced motion: stay static
  if (!gsap || !ScrollTrigger || !Lenis || !Motion) { root.classList.remove('anim'); return; }

  gsap.registerPlugin(ScrollTrigger);
  const { animate, inView, hover, press } = Motion;
  const EASE_OUT = [0.22, 1, 0.36, 1];

  /* Lenis, on the GSAP clock */
  const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#atas' ? 0 : document.querySelector(id);
    if (target === null || target === undefined) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -84, duration: 1.4 });
    history.pushState(null, '', id);
  });

  /* Split a heading into words that slide up out of a mask. Keeps the accessible name on the element. */
  function splitWords(el) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const words = [];
    (function walk(node) {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            outer.className = 'w';
            outer.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span');
            inner.className = 'wi';
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
            words.push(inner);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
    return words;
  }

  /* Hero intro */
  const heroWords = splitWords(document.querySelector('.hero h1'));
  gsap.set(heroWords, { yPercent: 115 });
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .to(heroWords, { yPercent: 0, duration: 1.1, stagger: 0.07 })
    .to('[data-hero]', { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, '-=0.75')
    .fromTo('.stage', { opacity: 0, y: 150 }, { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out' }, '-=1.1')
    .from('.aq__bars div', { '--h': 0, duration: 0.9, stagger: 0.07, ease: 'back.out(1.5)' }, '-=0.6');

  /* Hero parallax: the sun drifts slower than the page, the copy fades as it leaves */
  gsap.to('.hero__haze svg', { yPercent: 16, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__text', { y: -36, opacity: 0.35, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });

  /* Section headings: words rise out of a mask */
  document.querySelectorAll('main h2').forEach((h) => {
    const words = splitWords(h);
    gsap.set(words, { yPercent: 115 });
    ScrollTrigger.create({ trigger: h, start: 'top 86%', once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, duration: 0.95, stagger: 0.05, ease: 'power4.out' }) });
  });

  /* Counters: the final text is already in the HTML, so a failure leaves the right number */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const final = el.textContent;
    const state = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => {
      el.textContent = '0';
      gsap.to(state, { v: end, duration: 1.6, ease: 'power2.out',
        onUpdate: () => { el.textContent = Math.round(state.v); },
        onComplete: () => { el.textContent = final; } });
    } });
  });

  /* Big step numerals drift against the scroll */
  gsap.utils.toArray('.num').forEach((n) => {
    gsap.fromTo(n, { yPercent: 22 }, { yPercent: -8, ease: 'none',
      scrollTrigger: { trigger: n, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* Integration diagram: nodes appear, then the six arrows draw themselves */
  const net = document.querySelector('.net svg');
  if (net) {
    const arrows = [...net.querySelectorAll('g[stroke] path')];
    const nodes = [...net.querySelectorAll('g[text-anchor] > *')];
    arrows.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 });
    });
    gsap.set(nodes, { opacity: 0, scale: 0.85, transformOrigin: '50% 50%' });
    gsap.timeline({ scrollTrigger: { trigger: net, start: 'top 75%', once: true } })
      .to(nodes, { opacity: 1, scale: 1, duration: 0.7, stagger: 0.04, ease: 'back.out(1.6)' })
      .to(arrows, { opacity: 1, strokeDashoffset: 0, duration: 0.9, stagger: 0.14, ease: 'power2.inOut' }, '-=0.3');
  }

  /* Reading progress */
  gsap.to('.progress', { scaleX: 1, ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* Motion: card and row entrance, staggered within a row */
  document.querySelectorAll('.reveal').forEach((el) => {
    const idx = [...el.parentElement.children].filter((c) => c.classList.contains('reveal')).indexOf(el);
    inView(el, () => {
      animate(el, { opacity: [0, 1], transform: ['translateY(32px)', 'translateY(0px)'] },
        { duration: 0.85, delay: Math.max(0, idx) * 0.09, ease: EASE_OUT });
    }, { amount: 0.2 });
  });

  /* Motion: hover and press */
  const spring = { type: 'spring', stiffness: 320, damping: 20 };

  hover('.flist li', (row) => {
    const icon = row.querySelector('img');
    const title = row.querySelector('h3');
    animate(icon, { y: -6, rotate: -7, scale: 1.1 }, spring);
    animate(title, { x: 8 }, { duration: 0.3, ease: EASE_OUT });
    return () => {
      animate(icon, { y: 0, rotate: 0, scale: 1 }, spring);
      animate(title, { x: 0 }, { duration: 0.3, ease: EASE_OUT });
    };
  });

  hover('.partner', (card) => {
    const num = card.querySelector('.big b');
    const code = card.querySelector('code');
    animate(num, { y: -6, scale: 1.04 }, spring);
    animate(code, { x: 6 }, { duration: 0.3, ease: EASE_OUT });
    return () => {
      animate(num, { y: 0, scale: 1 }, spring);
      animate(code, { x: 0 }, { duration: 0.3, ease: EASE_OUT });
    };
  });

  hover('.how__steps li', (step) => {
    const num = step.querySelector('.num');
    animate(num, { scale: 1.06, rotate: -3 }, spring);
    return () => animate(num, { scale: 1, rotate: 0 }, spring);
  });

  hover('.btn', (btn) => {
    animate(btn, { scale: 1.035 }, { duration: 0.2, ease: EASE_OUT });
    return () => animate(btn, { scale: 1 }, { duration: 0.25, ease: EASE_OUT });
  });
  press('.btn', (btn) => {
    animate(btn, { scale: 0.97 }, { duration: 0.1 });
    return () => animate(btn, { scale: 1 }, spring);
  });

  hover('.phone', (phone) => {
    animate(phone, { y: -10 }, spring);
    return () => animate(phone, { y: 0 }, spring);
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
}

try {
  startMotion();
} catch (err) {
  // Never leave content hidden because an animation failed.
  root.classList.remove('anim');
  console.error('Avela motion layer failed, showing static page.', err);
}
