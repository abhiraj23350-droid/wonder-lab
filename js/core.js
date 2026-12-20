/* core.js: shared helpers, the page router, stars, toast and confetti.
   Every chapter file calls Game.register({...}) with its text and a build() function. */

const Game = { specs: {}, order: [], chapters: {}, done: {}, current: null };
const STORE_KEY = 'nobody-boss-stars-v1';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);

/* h('div', {class:'x'}, 'text', childElement)  builds a DOM element in one line */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(kid));
  }
  return el;
}

/* ---------- saving stars (in the browser only) ---------- */
function loadDone() {
  try { Game.done = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { Game.done = {}; }
}
function saveDone() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(Game.done)); } catch (e) { /* private mode: fine */ }
}
Game.isDone = (id, i) => !!Game.done[id + ':' + i];
Game.starsFor = id => Game.specs[id].missions.filter((_, i) => Game.isDone(id, i)).length;
Game.totalStars = () => Game.order.reduce((s, id) => s + Game.starsFor(id), 0);
Game.maxStars = () => Game.order.reduce((s, id) => s + Game.specs[id].missions.length, 0);
Game.markDone = function (id, i) {
  if (Game.isDone(id, i)) return false;
  Game.done[id + ':' + i] = true; saveDone(); refreshStars(); return true;
};

function refreshStars() {
  const total = Game.totalStars(), max = Game.maxStars();
  const badge = $('#starTotal');
  if (badge) { badge.textContent = '⭐ ' + total + '/' + max; badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
  for (const id of Game.order) {
    const el = $('#cardstars-' + id);
    if (el) el.textContent = Game.specs[id].missions.map((_, i) => Game.isDone(id, i) ? '⭐' : '☆').join('');
  }
  const fin = $('#finale');
  if (fin) fin.hidden = total < max;
}

/* ---------- toast + confetti ---------- */
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
function confetti() {
  if (reduceMotion) return;
  const c = $('#confetti'), ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const colors = ['#ff4f9a', '#ffd23f', '#27e0a8', '#38b6ff', '#8b5cf6', '#ff8a3d'];
  const ps = Array.from({ length: 110 }, (_, i) => ({
    x: innerWidth / 2 + (Math.random() - .5) * 260, y: innerHeight * 0.55,
    vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 5, r: 4 + Math.random() * 5,
    c: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .5, life: 1
  }));
  (function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    let alive = false;
    for (const p of ps) {
      p.vy += .4; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .011;
      if (p.life <= 0) continue;
      alive = true;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 2); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
    }
    if (alive) requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}
function celebrate(msg) { toast(msg); confetti(); }

/* ---------- canvas helpers ---------- */
/* A crisp canvas: drawing coordinates are always w x h, whatever the screen size or pixel density. */
function makeLayer(w, hgt) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvas, ctx, w, h: hgt, dpr };
}
function makeCanvas(w, hgt, parent, label) {
  const L = makeLayer(w, hgt);
  L.canvas.style.aspectRatio = w + ' / ' + hgt;
  if (label) { L.canvas.setAttribute('role', 'img'); L.canvas.setAttribute('aria-label', label); }
  parent.append(L.canvas);
  L.toLocal = e => {                      // mouse/touch position -> drawing coordinates
    const r = L.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * hgt / r.height };
  };
  return L;
}

/* A loop that runs every animation frame and gives you dt (seconds since last frame) */
function makeLoop(update) {
  let id = 0, last = 0, on = false;
  function frame(t) {
    if (!on) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t; update(dt, t / 1000);
    id = requestAnimationFrame(frame);
  }
  return {
    start() { if (on) return; on = true; last = performance.now(); id = requestAnimationFrame(frame); },
    stop() { on = false; cancelAnimationFrame(id); }
  };
}

/* ---------- UI building blocks ---------- */
function addSlider(parent, o) {
  const out = h('output', {}, o.fmt ? o.fmt(o.value) : o.value);
  const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value, 'aria-label': o.label });
  const paint = () => input.style.setProperty('--p', ((input.value - o.min) / (o.max - o.min) * 100) + '%');
  input.addEventListener('input', () => { const v = +input.value; out.textContent = o.fmt ? o.fmt(v) : v; paint(); o.onInput(v); });
  paint();
  parent.append(h('label', { class: 'slider' }, h('div', { class: 'slider-top' }, h('span', {}, o.label), out), input));
  return { input, get: () => +input.value, set(v) { input.value = v; out.textContent = o.fmt ? o.fmt(+v) : v; paint(); } };
}
function addButton(parent, text, onClick, cls) {
  const b = h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick: onClick }, text);
  parent.append(b); return b;
}
/* A row of toggle buttons where exactly one is pressed */
function addSegmented(parent, label, items, value, onChange) {
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': label });
  const buttons = items.map(it => {
    const b = h('button', { type: 'button', 'aria-pressed': String(it.value === value), onclick: () => set(it.value, true) }, it.label);
    seg.append(b); return b;
  });
  function set(v, fire) { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i].value === v))); if (fire) onChange(v); }
  if (label) parent.append(h('span', { class: 'seg-label' }, label));
  parent.append(seg);
  return { set };
}
function makeMeter(parent, goalPct) {
  const fill = h('i'), box = h('div', { class: 'meter' }, fill);
  if (goalPct) { const g = h('span', { class: 'goal' }); g.style.left = goalPct + '%'; box.append(g); }
  parent.append(box);
  return v => { fill.style.width = Math.max(0, Math.min(100, v)) + '%'; };
}

/* ---------- building one chapter page from its spec ---------- */
function buildChapter(spec) {
  const page = $('#page-' + spec.id);
  page.style.setProperty('--accent', spec.accent);
  page.style.setProperty('--accent-ink', spec.accentInk || '#2a1f5c');

  const stage = h('div', { class: 'stage' });
  const under = h('div', { class: 'under stage-col' });
  const controls = h('div', { class: 'card controls' }, h('h3', {}, '🎛️ Controls'));
  const missionList = h('ol');
  const guessResult = h('p', { class: 'guess-result' });

  /* guess-first card */
  const g = spec.guess, locked = h('p', { class: 'locked' });
  const opts = h('div', { class: 'opts' });
  g.options.forEach((text, i) => {
    const b = h('button', { class: 'btn opt', type: 'button' }, text);
    b.addEventListener('click', () => {
      opts.querySelectorAll('button').forEach(x => x.disabled = true);
      b.classList.add('picked');
      locked.textContent = 'Locked in! 🔒 Now go and test it →';
      guessResult.textContent = (i === g.answer ? '✅ You guessed "' : '🤔 You guessed "') + text + '". ' + (i === g.answer ? g.right : g.wrong);
    });
    opts.append(b);
  });
  const guessCard = h('div', { class: 'card guess' }, h('h3', {}, '🤔 Guess first!'), h('p', {}, g.q), opts, locked);

  const whyBody = h('div', { class: 'why-body' }, guessResult, spec.why.map(t => h('p', { html: t })));
  const why = h('details', { class: 'card why' }, h('summary', {}, '🧠 Why did that happen?'), whyBody);

  page.append(
    h('div', { class: 'chapter-head' },
      h('div', { class: 'big-emoji', 'aria-hidden': 'true' }, spec.emoji),
      h('div', {}, h('h1', {}, spec.title), h('p', { class: 'question' }, spec.question))),
    h('div', { class: 'chapter-grid' },
      h('div', { class: 'stage-col' }, h('div', { class: 'card stage-card' }, stage), under),
      h('div', { class: 'side-col' }, guessCard, controls, h('div', { class: 'card missions' }, h('h3', {}, '⭐ Missions'), missionList), why))
  );

  const items = spec.missions.map(text => {
    const li = h('li', { class: 'mission' }, h('span', { class: 'star' }, '☆'), h('span', { class: 'mtext' }, text));
    missionList.append(li); return li;
  });
  const refresh = () => items.forEach((li, i) => {
    const d = Game.isDone(spec.id, i);
    li.classList.toggle('done', d); li.firstChild.textContent = d ? '⭐' : '☆';
  });
  refresh();
  const missions = {
    complete(i) { if (Game.markDone(spec.id, i)) { refresh(); celebrate('⭐ Mission ' + (i + 1) + ' complete!'); } },
    done: i => Game.isDone(spec.id, i)
  };
  return { stage, under, controls, missions, page };
}

/* ---------- boot + router ---------- */
function route() {
  const wanted = (location.hash || '#home').slice(1);
  const id = (wanted === 'home' || Game.chapters[wanted]) ? wanted : 'home';
  if (Game.current && Game.current !== id && Game.chapters[Game.current]) Game.chapters[Game.current].stop();
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + id));
  document.querySelectorAll('#nav .chip').forEach(c => {
    if (c.dataset.id === id) c.setAttribute('aria-current', 'page'); else c.removeAttribute('aria-current');
  });
  Game.current = id;
  if (Game.chapters[id]) Game.chapters[id].start();
  document.title = (id === 'home' ? '' : Game.specs[id].title + ' · ') + 'Wonder Lab!';
  window.scrollTo(0, 0);
}

function boot() {
  loadDone();
  const nav = $('#nav'), cards = $('#cards');
  nav.append(h('a', { class: 'chip', href: '#home', 'data-id': 'home' }, '🏠 Home'));
  for (const id of Game.order) {
    const s = Game.specs[id];
    const chip = h('a', { class: 'chip', href: '#' + id, 'data-id': id }, s.emoji + ' ' + s.title);
    chip.style.setProperty('--chip', s.accent); nav.append(chip);
    const card = h('a', { class: 'chapter-card', href: '#' + id },
      h('div', { class: 'badge', 'aria-hidden': 'true' }, s.emoji),
      h('h3', {}, s.title), h('p', {}, s.tagline),
      h('div', { class: 'card-stars', id: 'cardstars-' + id }));
    card.style.setProperty('--accent', s.accent); cards.append(card);
    Game.chapters[id] = s.build(buildChapter(s));
  }
  refreshStars();
  $('#starTotal').classList.remove('pop');
  window.addEventListener('hashchange', route);
  route();
}
document.addEventListener('DOMContentLoaded', boot);
Game.register = spec => { Game.specs[spec.id] = spec; Game.order.push(spec.id); };
