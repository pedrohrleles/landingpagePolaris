import '@fontsource-variable/plus-jakarta-sans';
import './style.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createPolaris3D } from './polaris3d.js';
import { demoPonto, demoFunil, demoFerias, demoCursos, demoClima, demoAssinatura } from './demos.js';

gsap.registerPlugin(ScrollTrigger);

// a página sempre abre no topo (o navegador costuma restaurar a rolagem anterior)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) window.scrollTo(0, 0);

const html = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (reduced) html.classList.add('no-motion');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const vw = () => window.innerWidth / 100;

$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

/* ------------------------------------------------------------------
   Rolagem suave
------------------------------------------------------------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const target = id === '#topo' ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { duration: 1.8 });
  else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY });
});

/* ------------------------------------------------------------------
   P em 3D
------------------------------------------------------------------- */
let pose = { x: 0, y: 0, scale: 1, rotY: 0, rotX: 0, rotZ: 0, opacity: 1 };
try {
  pose = createPolaris3D($('#gl'), { reduced }).pose;
} catch (err) {
  // sem WebGL: a página segue sem o P em 3D
  $('#gl').remove();
}
const wide = () => window.innerWidth > 900;
// posição do P na abertura: centro da tela (no celular, um pouco abaixo do título)
const heroPose = () => ({ x: 0, y: wide() ? 2 : 14, scale: 1, rotY: 0, rotZ: 0, opacity: 1 });

/* ------------------------------------------------------------------
   Demonstrações
------------------------------------------------------------------- */
demoPonto($('.demo-ponto'));
demoFunil($('.demo-funil'));
demoFerias($('.demo-ferias'));
demoCursos($('.demo-cursos'));
demoClima($('.demo-clima'));
demoAssinatura($('.demo-assinatura'));

/* ------------------------------------------------------------------
   Cursor
------------------------------------------------------------------- */
function cursor() {
  if (!finePointer) return;
  html.classList.add('has-cursor');
  const c = $('.cursor');
  const ring = $('.cursor__ring');
  const dot = $('.cursor__dot');
  const label = ring.querySelector('em');
  const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    rx(e.clientX); ry(e.clientY);
    gsap.set(dot, { x: e.clientX, y: e.clientY });
  });
  document.addEventListener('pointerover', (e) => {
    const lab = e.target.closest('[data-cursor]');
    const link = e.target.closest('a, button, .conf__row');
    if (lab && !link) { label.textContent = lab.dataset.cursor; c.classList.add('has-label'); }
    else c.classList.remove('has-label');
    c.classList.toggle('is-link', !!link);
  });
}

/* ------------------------------------------------------------------
   Hero: gotas que seguem o cursor e revelam o azul
------------------------------------------------------------------- */
function blobs() {
  const hero = $('.hero');
  const g = $('.hero__blobs');
  const N = 16;
  const ns = 'http://www.w3.org/2000/svg';
  const pts = Array.from({ length: N }, (_, i) => {
    const c = document.createElementNS(ns, 'circle');
    g.appendChild(c);
    return { c, x: -500, y: -500, r: 0, i };
  });
  const target = { x: -500, y: -500, active: false, last: 0 };
  hero.addEventListener('pointermove', (e) => {
    const b = hero.getBoundingClientRect();
    target.x = e.clientX - b.left;
    target.y = e.clientY - b.top;
    target.active = true;
    target.last = performance.now();
  });
  hero.addEventListener('pointerleave', () => (target.active = false));

  let visible = true;
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => (visible = s.isActive) });

  gsap.ticker.add((time) => {
    if (!visible) return;
    const idle = !target.active || performance.now() - target.last > 2600;
    let tx = target.x, ty = target.y;
    if (idle || !finePointer) {
      // passeio automático quando não há mouse
      const w = hero.clientWidth, h = hero.clientHeight;
      tx = w * (0.5 + 0.32 * Math.sin(time * 0.35));
      ty = h * (0.48 + 0.22 * Math.sin(time * 0.53 + 1));
    }
    const base = Math.max(60, Math.min(150, window.innerWidth * 0.085));
    pts.forEach((p, i) => {
      const lead = i === 0 ? { x: tx, y: ty } : pts[i - 1];
      const k = i === 0 ? 0.22 : 0.38;
      p.x += (lead.x - p.x) * k;
      p.y += (lead.y - p.y) * k;
      const rr = base * (1 - i / (N + 2)) * (reduced ? 0 : 1);
      p.r += (rr - p.r) * 0.1;
      p.c.setAttribute('cx', p.x.toFixed(1));
      p.c.setAttribute('cy', p.y.toFixed(1));
      p.c.setAttribute('r', Math.max(0, p.r).toFixed(1));
    });
  });
}

/* ------------------------------------------------------------------
   Abertura: contador, cortina, letras sobem e o P entra girando
------------------------------------------------------------------- */
function intro() {
  const loader = $('.loader');
  const count = $('[data-count]');
  const bar = $('.loader__bar i');
  const letters = $$('.hero__word-base > span');
  const done = () => {
    document.body.classList.remove('is-loading');
    lenis?.start();
    ScrollTrigger.refresh();
  };

  if (reduced) {
    loader.remove();
    Object.assign(pose, heroPose());
    done();
    return;
  }

  gsap.set(letters, { yPercent: 110 });
  Object.assign(pose, heroPose(), { scale: 0, rotY: -Math.PI * 2.5 });
  const n = { v: 0 };
  const tl = gsap.timeline();
  tl.to(n, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { count.textContent = Math.round(n.v); bar.style.transform = `scaleX(${n.v / 100})`; } })
    .to(loader, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '+=0.15')
    .to(letters, { yPercent: 0, duration: 1.4, stagger: 0.05, ease: 'expo.out' }, '-=0.45')
    .to(pose, { scale: 1, rotY: 0, duration: 2.2, ease: 'expo.out' }, '<0.1')
    .from(['.hero__kicker', '.hero__bottom', '.nav'], { opacity: 0, y: 16, duration: 1, stagger: 0.08 }, '<0.4')
    .add(() => { loader.remove(); done(); }, '<');
}

/* ------------------------------------------------------------------
   Cenas de rolagem
------------------------------------------------------------------- */
function scenes() {
  if (reduced) {
    $$('.manifesto__text').forEach(splitWords);
    return;
  }

  // hero: letras se espalham e o P vai para a direita girando
  const letters = $$('.hero__word-base > span');
  gsap.to(letters, {
    y: (i) => (i % 2 ? -1 : 1) * (60 + i * 18),
    x: (i) => (i - 3) * vw() * 4,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to(['.hero__kicker', '.hero__bottom'], { opacity: 0, y: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '40% top', scrub: true } });

  gsap.fromTo(pose, { x: 0, y: () => (wide() ? 2 : 14), scale: 1, rotY: 0, rotZ: 0, opacity: 1 }, {
    x: () => (wide() ? 30 : 18), y: () => (wide() ? 0 : 22), scale: () => (wide() ? 0.85 : 0.6), rotY: Math.PI * 1.1, rotZ: -0.12, opacity: 1,
    ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
  });

  // manifesto: palavras acendem; o P continua girando
  const words = splitWords($('.manifesto__text'));
  gsap.to(words, {
    opacity: 1, stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top 60%', end: 'bottom bottom', scrub: true },
  });
  gsap.fromTo(pose, { rotY: Math.PI * 1.1, rotX: 0 }, {
    rotY: Math.PI * 2, rotX: 0.25, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.manifesto', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });

  // por dentro: a janela começa deitada em 3D, se endireita e troca de tela
  {
    const shots = $$('.browser__screens .shot');
    const labels = $$('.dentro__labels li');
    gsap.set(shots.slice(1), { opacity: 0 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.dentro', start: 'top top', end: 'bottom bottom', scrub: 0.8,
        onUpdate: (st) => {
          const k = st.progress < 0.5 ? 0 : st.progress < 0.76 ? 1 : 2;
          labels.forEach((l, i) => l.classList.toggle('is-on', i === k));
        },
      },
    });
    tl.fromTo('.browser', { rotateX: 42, scale: 0.68, yPercent: 22 }, { rotateX: 0, scale: 1, yPercent: 0, duration: 0.35, ease: 'power2.out' }, 0)
      .to('.dentro__title', { opacity: 0, y: -40, duration: 0.15 }, 0.2)
      .fromTo(shots[1], { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.08 }, 0.48)
      .fromTo(shots[2], { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.08 }, 0.74)
      .to('.browser', { scale: 0.92, duration: 0.12 }, 0.88);
    gsap.from('.dentro__title .mask > span', { yPercent: 110, stagger: 0.1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.dentro', start: 'top 60%' } });
  }

  // perfis: o P sai de cena para cima, as cartas são distribuídas
  gsap.fromTo(pose, { y: () => (wide() ? 0 : 22), opacity: 1 }, {
    y: -70, opacity: 0, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.perfis', start: 'top bottom', end: 'top top', scrub: 0.6, invalidateOnRefresh: true },
  });
  gsap.from('.perfis__title .mask > span', {
    yPercent: 110, stagger: 0.1, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: '.perfis', start: 'top 55%' },
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const cards = $$('.card');
    const final = [
      { xPercent: -112, rotate: -7, y: 30 },
      { xPercent: 0, rotate: 0, y: -10 },
      { xPercent: 112, rotate: 7, y: 30 },
    ];
    gsap.set(cards, { y: () => window.innerHeight, rotate: (i) => (i - 1) * 18, rotateX: 40 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.perfis', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
    cards.forEach((c, i) => tl.to(c, { ...final[i], rotateX: 0, duration: 1, ease: 'power3.out' }, i * 0.7));
    tl.to({}, { duration: 0.5 });
    return () => gsap.set(cards, { clearProps: 'all' });
  });

  // módulos: trilho horizontal; cada cartão gira levemente ao entrar
  mm.add('(min-width: 901px)', () => {
    const track = $('.modulos__track');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.modulos__pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true,
        onUpdate: (s) => gsap.set('.modulos__progress i', { scaleX: s.progress }),
      },
    });
    $$('.mcard').forEach((card) => {
      gsap.fromTo(card, { rotateY: -14, scale: 0.86, transformPerspective: 1600 }, {
        rotateY: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true },
      });
      gsap.fromTo(card.querySelector('h3'), { xPercent: 30, opacity: 0.2 }, {
        xPercent: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 90%', end: 'left 30%', scrub: true },
      });
    });
  });

  // jornada: a linha da constelação se desenha com a rolagem
  mm.add('(min-width: 901px)', () => {
    const line = $('.constel__line');
    const len = line.getTotalLength();
    const steps = $$('.constel__steps li');
    // fração do caminho em que cada estrela é alcançada
    const pts = [[60, 430], [230, 250], [420, 340], [590, 150], [770, 260], [940, 90]];
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const fr = acc.map((a) => a / acc[acc.length - 1]);
    gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(steps, { opacity: 0, y: 16 });
    gsap.set(steps.map((s) => s.querySelector('.star')), { scale: 0 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.jornada__pin', start: 'top top', end: '+=220%', pin: true, scrub: 0.8 } });
    tl.to(line, { strokeDashoffset: 0, duration: 1, ease: 'none' }, 0);
    steps.forEach((s, i) => {
      const at = Math.max(0, fr[i] - 0.02);
      tl.to(s.querySelector('.star'), { scale: 1, duration: 0.06, ease: 'back.out(3)' }, at)
        .to(s, { opacity: 1, y: 0, duration: 0.08, ease: 'power2.out' }, at);
    });
    tl.to({}, { duration: 0.15 });
    return () => gsap.set([line, ...steps], { clearProps: 'all' });
  });

  // galeria: colunas em velocidades diferentes
  mm.add('(min-width: 801px)', () => {
    $$('.galeria__col').forEach((col) => {
      const sp = +col.dataset.speed;
      gsap.fromTo(col, { yPercent: -sp * 60 }, { yPercent: sp * 60, ease: 'none', scrollTrigger: { trigger: '.galeria', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
  $$('.galeria .shot').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(18% 10% 18% 10% round 14px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 14px)', ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 55%', scrub: true },
    });
  });

  // app: os três celulares se abrem em leque
  {
    const ph = $$('.phone-frame');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.app', start: 'top 80%', end: 'center center', scrub: 0.8 } });
    tl.fromTo(ph[0], { xPercent: 0, rotate: 0, y: 60 }, { xPercent: -78, rotate: -9, y: 30, ease: 'none' }, 0)
      .fromTo(ph[2], { xPercent: 0, rotate: 0, y: 60 }, { xPercent: 78, rotate: 9, y: 30, ease: 'none' }, 0)
      .fromTo(ph[1], { y: 120, scale: 0.9 }, { y: -10, scale: 1, ease: 'none' }, 0);
  }

  // conformidade: as linhas deslizam ao entrar
  $$('.conf__row').forEach((row) => {
    gsap.from(row.querySelector('.conf__name'), {
      xPercent: -12, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: row, start: 'top 95%', end: 'top 60%', scrub: true },
    });
  });

  // CTA: o P volta, o título sobe
  gsap.fromTo(pose, { x: () => (wide() ? 16 : 0), y: 70, opacity: 0, scale: 0.5, rotY: Math.PI * 2, rotX: 0 }, {
    x: () => (wide() ? 16 : 0), y: () => (wide() ? 10 : 4), opacity: 1, scale: () => (wide() ? 0.62 : 0.45), rotY: Math.PI * 4, rotX: 0,
    ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top top', scrub: 0.6, invalidateOnRefresh: true },
  });
  gsap.from('.cta__title .mask > span', {
    yPercent: 110, stagger: 0.12, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.cta', start: 'top 45%' },
  });

  // o P sai junto com a seção quando o rodapé entra
  gsap.fromTo(pose, { y: () => (wide() ? 10 : 4), opacity: 1 }, {
    y: -80, opacity: 0, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'top 20%', scrub: 0.6, invalidateOnRefresh: true },
  });

  // rodapé: letras gigantes sobem
  gsap.from('.footer__mark span', {
    yPercent: 100, stagger: 0.04, ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
}

// prints: se existir public/prints/imgN.(png|jpg|webp), mostra a imagem no lugar do espaço reservado
function loadShots() {
  $$('.shot[data-img]').forEach((fig) => {
    const n = fig.dataset.img;
    const exts = ['png', 'jpg', 'webp'];
    const tryNext = (i) => {
      if (i >= exts.length) return;
      const img = new Image();
      img.alt = fig.querySelector('small')?.textContent || '';
      img.decoding = 'async';
      img.onload = () => { fig.appendChild(img); fig.classList.add('has-img'); };
      img.onerror = () => tryNext(i + 1);
      img.src = `/prints/img${n}.${exts[i]}`;
    };
    tryNext(0);
  });
}

function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words
    .map((w) => `<span class="w${/^norte/.test(w) ? ' is-blue' : ''}" aria-hidden="true">${w}</span>`)
    .join(' ');
  return $$('.w', el);
}

/* ------------------------------------------------------------------
   Faixa azul: duas linhas em sentidos opostos, aceleram com a rolagem
------------------------------------------------------------------- */
function marquee() {
  const rows = $$('.marquee__row').map((row) => {
    row.appendChild(row.firstElementChild.cloneNode(true));
    return { parts: $$('.marquee__inner', row), dir: +row.dataset.dir, x: 0 };
  });
  let skew = 0;
  gsap.ticker.add((_, dt) => {
    if (reduced) return;
    const v = lenis ? lenis.velocity : 0;
    skew += (Math.max(-10, Math.min(10, v * -0.3)) - skew) * 0.1;
    rows.forEach((r) => {
      const w = r.parts[0].offsetWidth;
      r.x += r.dir * (0.05 + Math.min(2.2, Math.abs(v) * 0.05)) * dt;
      if (r.x <= -w) r.x += w;
      if (r.x > 0) r.x -= w;
      r.parts.forEach((p) => (p.style.transform = `translateX(${r.x}px) skewX(${skew.toFixed(2)}deg)`));
    });
  });
}

/* ------------------------------------------------------------------
   Nav e botão magnético
------------------------------------------------------------------- */
function nav() {
  const n = $('.nav');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => {
      const y = s.scroll();
      n.classList.toggle('is-solid', y > window.innerHeight * 0.8);
      n.classList.toggle('is-hidden', s.direction === 1 && y > window.innerHeight * 0.5);
    },
  });
}

function magnetic() {
  if (!finePointer || reduced) return;
  $$('[data-magnetic]').forEach((btn) => {
    const label = btn.querySelector('span');
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.7, ease: 'elastic.out(1, 0.5)' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.7, ease: 'elastic.out(1, 0.5)' });
    const lx = gsap.quickTo(label, 'x', { duration: 0.7, ease: 'power3' });
    const ly = gsap.quickTo(label, 'y', { duration: 0.7, ease: 'power3' });
    btn.addEventListener('pointermove', (e) => {
      const b = btn.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      xTo(dx * 0.4); yTo(dy * 0.4); lx(dx * 0.15); ly(dy * 0.15);
    });
    btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); lx(0); ly(0); });
  });
}

loadShots();
cursor();
blobs();
scenes();
marquee();
nav();
magnetic();
document.fonts.ready.then(() => {
  ScrollTrigger.refresh();
  intro();
});
