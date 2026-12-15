// Pequenas demonstrações interativas de cada módulo.
// Tudo aqui é ilustrativo e roda só no navegador; nada é enviado para servidor.

import gsap from 'gsap';

const pad = (n) => String(n).padStart(2, '0');

/* ---------------- Ponto eletrônico ---------------- */
export function demoPonto(root) {
  if (!root) return;
  const clock = root.querySelector('[data-clock]');
  const sec = root.querySelector('[data-clock-s]');
  const date = root.querySelector('[data-date]');
  const btn = root.querySelector('.btn-ponto');
  const ring = root.querySelector('.btn-ponto__ring');
  const log = root.querySelector('.phone__log');
  const labels = ['Entrada', 'Saída para almoço', 'Volta do almoço', 'Saída'];
  let marks = [];

  const tick = () => {
    const d = new Date();
    clock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    sec.textContent = pad(d.getSeconds());
    date.textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  tick();
  setInterval(tick, 1000);

  const render = () => {
    log.innerHTML = '';
    if (!marks.length) {
      log.innerHTML = '<li class="is-empty">Nenhuma marcação hoje</li>';
      return;
    }
    marks.forEach((m) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${m.label}</span><b>${m.time}</b>`;
      log.appendChild(li);
    });
  };
  render();

  btn.addEventListener('click', () => {
    if (marks.length >= labels.length) marks = [];
    const d = new Date();
    marks.push({ label: labels[marks.length], time: `${pad(d.getHours())}:${pad(d.getMinutes())}` });
    render();
    const li = log.lastElementChild;
    gsap.from(li, { y: 14, opacity: 0, duration: 0.5, ease: 'power3.out' });
    gsap.fromTo(ring, { scale: 1, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.9, ease: 'power2.out' });
    btn.textContent = '';
    btn.append(ring, marks.length >= labels.length ? 'Recomeçar' : 'Bater ponto');
  });
}

/* ---------------- Recrutamento ---------------- */
export function demoFunil(root) {
  if (!root) return;
  const cols = [...root.querySelectorAll('.funil__col')];
  const people = [
    ['Ana Souza', 'Analista de DP', '#4f8ef7'],
    ['Bruno Lima', 'Dev front-end', '#4338ca'],
    ['Carla Dias', 'Designer', '#06164f'],
    ['Diego Melo', 'Vendas', '#3a62e0'],
    ['Elisa Rocha', 'Financeiro', '#2820a0'],
  ];
  const counts = () => cols.forEach((c) => {
    const h = c.querySelector('h4');
    const n = c.querySelectorAll('.cand').length;
    h.innerHTML = `${h.dataset.name}<em>${n}</em>`;
  });
  cols.forEach((c) => (c.querySelector('h4').dataset.name = c.querySelector('h4').textContent));

  people.forEach(([name, role, color], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cand';
    b.dataset.stage = '0';
    const ini = name.split(' ').map((p) => p[0]).join('');
    b.innerHTML = `<span class="cand__av" style="background:${color}">${ini}</span><span>${name}<small>${role}</small></span>`;
    b.setAttribute('aria-label', `${name}, ${role}. Avançar etapa`);
    cols[i < 3 ? 0 : 1].appendChild(b);
    if (i >= 3) b.dataset.stage = '1';
    b.addEventListener('click', () => {
      let st = +b.dataset.stage;
      const first = b.getBoundingClientRect();
      if (st >= cols.length - 1) {
        // contratado: volta para a triagem para poder brincar de novo
        b.classList.toggle('is-hired');
        if (!b.classList.contains('is-hired')) { st = -1; } else { gsap.fromTo(b, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); return; }
      }
      st += 1;
      b.dataset.stage = String(st);
      cols[st].appendChild(b);
      const last = b.getBoundingClientRect();
      gsap.fromTo(b, { x: first.left - last.left, y: first.top - last.top }, { x: 0, y: 0, duration: 0.6, ease: 'power3.out' });
      counts();
    });
  });
  counts();
}

/* ---------------- Férias ---------------- */
export function demoFerias(root) {
  if (!root) return;
  const grid = root.querySelector('.cal__grid');
  const monthEl = root.querySelector('[data-cal-month]');
  const countEl = root.querySelector('[data-cal-count]');
  const now = new Date();
  const y = now.getFullYear();
  const m = (now.getMonth() + 1) % 12;
  const yy = m === 0 ? y + 1 : y;
  const first = new Date(yy, m, 1);
  const days = new Date(yy, m + 1, 0).getDate();
  const label = first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  monthEl.textContent = label.charAt(0).toUpperCase() + label.slice(1);

  for (let i = 0; i < first.getDay(); i++) {
    const s = document.createElement('span');
    s.className = 'pad';
    grid.appendChild(s);
  }
  const btns = [];
  for (let d = 1; d <= days; d++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = d;
    b.dataset.day = d;
    const wd = new Date(yy, m, d).getDay();
    if (wd === 0 || wd === 6) b.classList.add('is-weekend');
    grid.appendChild(b);
    btns.push(b);
  }

  let a = null, bEnd = null, dragging = false;
  const paint = () => {
    const lo = Math.min(a ?? 0, bEnd ?? a ?? 0), hi = Math.max(a ?? 0, bEnd ?? a ?? 0);
    btns.forEach((el) => {
      const d = +el.dataset.day;
      el.classList.toggle('is-in', a != null && d >= lo && d <= hi);
      el.classList.toggle('is-start', a != null && d === lo);
      el.classList.toggle('is-end', a != null && d === hi);
    });
    if (a == null) { countEl.textContent = 'Selecione os dias'; return; }
    const n = hi - lo + 1;
    countEl.textContent = `${n} ${n === 1 ? 'dia' : 'dias'} de férias`;
  };
  const dayAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.dataset && el.dataset.day ? +el.dataset.day : null;
  };
  grid.addEventListener('pointerdown', (e) => {
    const d = dayAt(e);
    if (d == null) return;
    dragging = true;
    a = d; bEnd = d;
    paint();
  });
  grid.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const d = dayAt(e);
    if (d != null && d !== bEnd) { bEnd = d; paint(); }
  });
  window.addEventListener('pointerup', () => (dragging = false));
  // teclado: Enter marca início/fim
  grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const d = +e.target.dataset.day;
    if (!d) return;
    e.preventDefault();
    if (a == null || bEnd !== a) { a = d; bEnd = d; } else { bEnd = d; }
    paint();
  });
  // período inicial de exemplo
  a = 6; bEnd = 15; paint();
}

/* ---------------- Treinamentos ---------------- */
export function demoCursos(root) {
  if (!root) return;
  const list = root.querySelector('.cursos');
  const cursos = [
    ['Integração de novos colaboradores', 4],
    ['NR-35: trabalho em altura', 5],
    ['Feedback para líderes', 3],
  ];
  cursos.forEach(([title, total], i) => {
    let done = i === 0 ? 3 : i === 1 ? 1 : 0;
    const li = document.createElement('li');
    li.className = 'curso';
    li.innerHTML = `
      <h4>${title}</h4>
      <p data-p></p>
      <button type="button">Próxima aula</button>
      <span class="curso__bar"><i></i></span>
      <div class="curso__cert" aria-hidden="true">
        <img src="/logo-160.jpg" alt="" />
        <div><strong>Certificado emitido</strong><span>${title}</span></div>
      </div>`;
    const p = li.querySelector('[data-p]');
    const bar = li.querySelector('.curso__bar i');
    const btn = li.querySelector('button');
    const cert = li.querySelector('.curso__cert');
    const upd = () => {
      p.textContent = `${done} de ${total} aulas`;
      bar.style.width = `${(done / total) * 100}%`;
      const ok = done >= total;
      li.classList.toggle('is-done', ok);
      cert.setAttribute('aria-hidden', String(!ok));
    };
    btn.addEventListener('click', () => { done = Math.min(total, done + 1); upd(); });
    cert.addEventListener('click', () => { done = 0; upd(); });
    upd();
    list.appendChild(li);
  });
}

/* ---------------- Clima ---------------- */
const faces = [
  ['Difícil', 'M9 16.5c1.6-1.6 4.4-1.6 6 0'],
  ['Pesada', 'M9 16c1.8-.8 4.2-.8 6 0'],
  ['Normal', 'M9 15.5h6'],
  ['Boa', 'M9 14.5c1.8 1 4.2 1 6 0'],
  ['Ótima', 'M8.5 14c1.9 2.4 5.1 2.4 7 0'],
];
export function demoClima(root) {
  if (!root) return;
  const opts = root.querySelector('.clima__opts');
  const chart = root.querySelector('.clima__chart');
  const total = root.querySelector('.clima__total');
  const votes = [0, 0, 0, 0, 0];
  const bars = faces.map(() => {
    const i = document.createElement('i');
    chart.appendChild(i);
    return i;
  });
  faces.forEach(([label, mouth], k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/><path d="${mouth}"/></svg>${label}`;
    b.addEventListener('click', () => {
      votes[k]++;
      const max = Math.max(...votes);
      const sum = votes.reduce((a, c) => a + c, 0);
      bars.forEach((bar, i) => (bar.style.height = `${Math.max(2, (votes[i] / max) * 100)}%`));
      total.textContent = `${sum} ${sum === 1 ? 'resposta' : 'respostas'} nesta demonstração`;
    });
    opts.appendChild(b);
  });
}

/* ---------------- Assinatura ---------------- */
export function demoAssinatura(root) {
  if (!root) return;
  const cv = root.querySelector('.doc__pad');
  const hint = root.querySelector('.doc__hint');
  const ok = root.querySelector('.doc__ok');
  const clear = root.querySelector('.doc__clear');
  const stamp = root.querySelector('.doc__stamp');
  const ctx = cv.getContext('2d');
  let drawing = false, last = null, ink = 0;

  const size = () => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = r.width * dpr;
    cv.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#06164f';
  };
  size();
  new ResizeObserver(size).observe(cv);

  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
  };
  cv.addEventListener('pointerdown', (e) => {
    if (stamp.classList.contains('is-on')) return;
    drawing = true;
    last = pos(e);
    cv.setPointerCapture(e.pointerId);
    hint.style.opacity = 0;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const v = dist / Math.max(1, p.t - last.t);
    ctx.lineWidth = Math.max(1, 3.2 - v * 1.4);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ink += dist;
    last = p;
    ok.disabled = ink < 60;
  });
  const end = () => (drawing = false);
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  clear.addEventListener('click', () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ink = 0;
    ok.disabled = true;
    hint.style.opacity = 1;
    stamp.classList.remove('is-on');
    ok.textContent = 'Assinar documento';
  });
  ok.addEventListener('click', () => {
    const d = new Date();
    stamp.textContent = `Assinado ${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    stamp.classList.add('is-on');
    ok.disabled = true;
    ok.textContent = 'Documento assinado';
  });
}
