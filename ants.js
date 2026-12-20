/* ants.js: Chapter 3 (the drawing and controls; the ant "brain" lives in antsim.js)
   Ants can't talk or see far. They only leave a smell trail and follow smells. */

Game.register({
  id: 'ants', emoji: '🐜', title: 'Ant Highways', accent: '#27e0a8', accentInk: '#2a1f5c',
  tagline: 'How do ants find the shortest way without a map?',
  question: 'No ant has a map or a plan, yet the colony finds the best route. How?',
  guess: {
    q: 'The food is on the other side of a rock wall. Door A is a short walk. Door B is a long way round. After a few minutes, which door will most ants use?',
    options: ['Door A (the short one)', 'Door B (the long one)', 'Half and half'],
    answer: 0, right: 'Yes! Now find out HOW they manage it.', wrong: 'Most ants end up using Door A. Let\'s see how!'
  },
  missions: [
    'Hungry colony: get 30 food pieces home to the nest.',
    'Short-door fans: get 80% of the last 20 trips to use Door A.',
    'Roadblock! Wall up Door A (use the button or draw walls), then get 15 trips home through Door B.'
  ],
  why: [
    'Here nobody is in charge: every ant follows a few tiny rules: <b>wander</b>, <b>smell</b> for a trail, <b>follow</b> a smelly trail, <b>drop smell</b> behind you, and pick up food or drop it at the nest. Nobody knows where the short path is.',
    'The ants that happen to use the short door finish their round trips <b>faster</b>, so their trail gets topped up more often. More smell attracts more ants, which makes even more smell. That is a <b>feedback loop</b>.',
    'Smell also <b>fades away</b>. The long route gets less smell, so it fades, and the colony forgets it. That is why they can find a new way when you block the door! Try setting "Smell fades" to "never" and see what goes wrong.',
    '🔬 Scientists tested this with real ants and a two-branch bridge. Computer scientists copied the idea to plan delivery routes and to send internet data. It even has a name: <i>ant colony optimisation</i>.'
  ],

  build(ui) {
    const sim = createAntSim();
    const W = sim.W, H = sim.H, CELL = sim.CELL, GW = sim.GW, GH = sim.GH;
    const scene = makeCanvas(W, H, ui.stage, 'A nest on the left, food on the right, and a rock wall with two doors between them. Ants walk between them.');
    const ctx = scene.ctx;
    scene.canvas.style.cursor = 'crosshair';

    let speed = 2, tool = 1, showSmell = true;           // tool: 1 = build wall, 0 = erase

    /* ---- ground (drawn once) ---- */
    const bg = (() => {
      const L = makeLayer(W, H), g = L.ctx;
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffeaa8'); gr.addColorStop(1, '#ffcf80');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(160,100,40,' + (Math.random() * .22) + ')'; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 0, 7); g.fill(); }
      return L.canvas;
    })();

    /* ---- controls ---- */
    const c = ui.controls;
    addSlider(c, { label: 'How many ants?', min: 20, max: 200, step: 10, value: sim.count, onInput: v => sim.setCount(v) });
    addSlider(c, { label: 'Smell fades...', min: 0, max: 100, step: 5, value: 25,
      fmt: v => v === 0 ? 'never' : v <= 15 ? 'very slowly' : v <= 40 ? 'slowly' : v <= 70 ? 'quickly' : 'very quickly',
      onInput: v => { sim.evap = v / 100 * 0.006; } });
    sim.evap = 25 / 100 * 0.006;
    addSegmented(c, 'Speed', [{ label: '1×', value: 1 }, { label: '2×', value: 2 }, { label: '4×', value: 4 }], 2, v => { speed = v; });
    addSegmented(c, 'Mouse tool (drag on the ground)', [{ label: '🧱 Build walls', value: 1 }, { label: '🧽 Erase', value: 0 }], 1, v => { tool = v; });
    addSegmented(c, 'Smell trails', [{ label: '👃 Show', value: true }, { label: 'Hide', value: false }], true, v => { showSmell = v; });
    const row = h('div', { class: 'btn-row' }); c.append(row);
    function setDoorA(value) {
      for (let r = sim.DOOR_A.r0; r <= sim.DOOR_A.r1; r++) for (let cc = sim.WALL_COL - 1; cc <= sim.WALL_COL; cc++) {
        const i = sim.idx(cc, r);
        if (value === 1 && sim.wall[i] === 0) { sim.wall[i] = 1; sim.home[i] = 0; sim.food[i] = 0; }
        if (value === 0 && sim.wall[i] === 1) sim.wall[i] = 0;
      }
    }
    addButton(row, '🚪 Wall up Door A', () => setDoorA(1));
    addButton(row, '🔓 Open Door A', () => setDoorA(0), 'ghost');
    addButton(row, '🗑️ Clear my walls', () => sim.clearPlayerWalls(), 'ghost');
    addButton(row, '🔄 New colony', () => sim.reset(true), 'ghost');
    c.append(h('p', { class: 'hint' }, 'Draw walls anywhere you like. Ants cannot cross them! 🔵 blue smell = "home is this way", 🩷 pink smell = "food is this way".'));

    /* ---- readouts ---- */
    const card = h('div', { class: 'card' }); ui.under.append(card);
    const deliveredPill = h('span', { class: 'pill' }, '🍎 0 delivered'), sharePill = h('span', { class: 'pill' }, '🚪 Door A share: –'), blockPill = h('span', { class: 'pill warn' }, '');
    blockPill.hidden = true;
    card.append(h('div', { class: 'pills' }, deliveredPill, sharePill, blockPill));
    card.append(h('div', { class: 'readout-top' }, h('span', {}, 'Share of the last 20 trips that used Door A'), h('span', {}, 'goal 80%')));
    const setMeter = makeMeter(card, 80);
    card.append(h('p', { class: 'hint' }, 'Watch the bar: at first the ants try both doors. Then the smell trails take over.'));

    /* ---- painting walls with the mouse ---- */
    let painting = false, last = null;
    function paintTo(p) {
      const from = last || p, dist = Math.hypot(p.x - from.x, p.y - from.y), n = Math.max(1, Math.ceil(dist / 5));
      for (let i = 1; i <= n; i++) sim.paint(from.x + (p.x - from.x) * i / n, from.y + (p.y - from.y) * i / n, 12, tool);
      last = p;
    }
    scene.canvas.addEventListener('pointerdown', e => { painting = true; last = null; scene.canvas.setPointerCapture(e.pointerId); paintTo(scene.toLocal(e)); });
    scene.canvas.addEventListener('pointermove', e => { if (painting) paintTo(scene.toLocal(e)); });
    const stopPaint = () => { painting = false; last = null; };
    scene.canvas.addEventListener('pointerup', stopPaint); scene.canvas.addEventListener('pointercancel', stopPaint);

    /* ---- drawing ---- */
    function drawSmell(layer, rgb) {
      for (let lvl = 1; lvl <= 5; lvl++) {
        ctx.fillStyle = 'rgba(' + rgb + ',' + (lvl * 0.11) + ')'; ctx.beginPath();
        for (let i = 0; i < layer.length; i++) {
          const v = layer[i]; if (v < 0.06) continue;
          if (Math.min(5, Math.ceil(Math.min(1, v / 3) * 5)) !== lvl) continue;
          ctx.rect((i % GW) * CELL, Math.floor(i / GW) * CELL, CELL, CELL);
        }
        ctx.fill();
      }
    }
    function draw() {
      ctx.drawImage(bg, 0, 0, W, H);
      if (showSmell) { drawSmell(sim.home, '56,182,255'); drawSmell(sim.food, '255,79,154'); }
      // walls: rocks (value 2) and player bricks (value 1)
      for (const [val, fill] of [[2, '#8f84c9'], [1, '#ff8a3d']]) {
        ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(42,31,92,.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < sim.wall.length; i++) if (sim.wall[i] === val) ctx.rect((i % GW) * CELL + .5, Math.floor(i / GW) * CELL + .5, CELL - 1, CELL - 1);
        ctx.fill(); ctx.stroke();
      }
      // nest, food, door labels
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = '#2a1f5c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sim.NEST.x, sim.NEST.y, sim.NEST.r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '38px sans-serif'; ctx.fillText('🏠', sim.NEST.x, sim.NEST.y + 2);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sim.FOOD.x, sim.FOOD.y, sim.FOOD.r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '36px sans-serif'; ctx.fillText('🍎', sim.FOOD.x, sim.FOOD.y + 2);
      [['A', 195], ['B', 440]].forEach(([t, y]) => {
        const yy = t === 'A' ? 140 : 405;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1f5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(400, yy, 15, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2a1f5c'; ctx.font = '700 17px Fredoka, system-ui, sans-serif'; ctx.fillText(t, 400, yy + 1);
      });
      // ants
      for (const a of sim.ants) {
        ctx.fillStyle = '#2a1f5c'; ctx.beginPath(); ctx.arc(a.x, a.y, 3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(a.x + Math.cos(a.ang) * 3.2, a.y + Math.sin(a.ang) * 3.2, 2, 0, 7); ctx.fill();
        if (a.carry) { ctx.fillStyle = '#ff2d6f'; ctx.beginPath(); ctx.arc(a.x + Math.cos(a.ang) * 5.5, a.y + Math.sin(a.ang) * 5.5, 2.6, 0, 7); ctx.fill(); }
      }
      ctx.textBaseline = 'alphabetic';
    }

    let readTimer = 0;
    function frame(dt) {
      for (let k = 0; k < speed; k++) sim.step();
      const blocked = sim.isBlocked(sim.DOOR_A);
      if (!blocked) sim.sinceBlock.B = 0;
      readTimer += dt;
      if (readTimer > 0.2) {
        readTimer = 0;
        const share = sim.shortShare(20), pct = share == null ? 0 : Math.round(share * 100);
        deliveredPill.textContent = '🍎 ' + sim.delivered + ' delivered';
        sharePill.textContent = '🚪 Door A share: ' + (share == null ? '–' : pct + '%');
        setMeter(pct);
        blockPill.hidden = !blocked;
        if (blocked) blockPill.textContent = '🧱 Door A is walled up · trips via Door B: ' + sim.sinceBlock.B;
      }
      if (sim.delivered >= 30) ui.missions.complete(0);
      if (!blocked && sim.trips.length >= 20 && sim.shortShare(20) >= 0.8) ui.missions.complete(1);
      if (blocked && sim.sinceBlock.B >= 15) ui.missions.complete(2);
      draw();
    }
    const loop = makeLoop(frame);

    return {
      start() { loop.start(); }, stop() { loop.stop(); },
      debug: { sim, fast(sec) { for (let i = 0; i < sec * 60; i++) sim.step(); }, setDoorA }
    };
  }
});
