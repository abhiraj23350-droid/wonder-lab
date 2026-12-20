/* rainbow.js: Chapter 4 (drawing + controls; the physics is in raymath.js)
   No raindrop "decides" anything. Each one just bends light. But there is an angle
   where the light piles up, and that pile-up IS the rainbow. */

Game.register({
  id: 'rainbow', emoji: '🌈', title: 'Rainbows', accent: '#b794ff', accentInk: '#2a1f5c',
  tagline: 'Why are rainbows always the same size?',
  question: 'Every raindrop just bends light. So why does a perfect arc appear?',
  guess: {
    q: 'A rainbow always sits at the same angle from the spot opposite the sun (the shadow of your head). Which angle?',
    options: ['About 22°', 'About 42°', 'About 90°'],
    answer: 1, right: 'Wow, you knew it!', wrong: 'It is about 42°. Now find out why that number is special!'
  },
  missions: [
    'Sweet spot: slide the ray to the height where light bends the most.',
    'Pile-up detective: turn on "Many rays", then click the tallest tower in the graph.',
    'Rainbow collector: collect all 7 colours to paint the whole rainbow.'
  ],
  why: [
    'Sunlight looks white, but it is a mix of colours. When it goes into a raindrop it <b>bends</b>. Each colour bends by a slightly different amount.',
    'Inside the drop, the light bounces off the back wall and bends again on the way out. Look at the bend angle: <b>no ray ever leaves at more than about 42°</b> from "straight back at the sun".',
    'That is the secret. Near the top of that hill the angle hardly changes, so <b>lots of rays come out at almost the same angle</b>. That is the tall tower in the graph. A pile-up of light looks bright, and that bright band is the rainbow.',
    'Red bends the least (peak 42.4°) and violet the most (40.6°). So red ends up on the <b>outside</b> of the rainbow and violet on the <b>inside</b>.',
    'It is an arc because every drop that sends light to your eyes sits at the same angle from the shadow of your head, and all the points at one angle around a spot make a circle. Your friend next to you sees light from different drops, so <b>everybody has their own personal rainbow</b>. 🌈'
  ],

  build(ui) {
    const W = 800, H = 480, C = { x: 470, y: 185 }, R = 135;
    const RM = window.RayMath, COLORS = RM.COLORS;
    const peaks = COLORS.map(c => RM.peak(c.n).psi);                // each colour's best angle
    const whitePeak = RM.peak(RM.WHITE_N).psi;
    const scene = makeCanvas(W, H, ui.stage, 'A big raindrop. A sunbeam enters on the left, bounces inside, and leaves at an angle.');
    const ctx = scene.ctx;
    scene.canvas.style.cursor = 'ns-resize';

    let u = 0.4, colorIdx = -1, many = false, rayCount = 60, sweeping = false, dragging = false;
    let collected = COLORS.map(() => false), bestSeen = 0, hoverBin = -1, tower = null;

    /* ---- scenery (drawn once) ---- */
    const bg = (() => {
      const L = makeLayer(W, H), g = L.ctx;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7fd3ff'); sky.addColorStop(1, '#e4f7ff');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.85)';
      [[120, 330, 1], [640, 400, 1.2], [300, 440, .8], [730, 120, .9]].forEach(([x, y, s]) => {
        [[0, 0, 34], [34, 8, 28], [-34, 10, 26], [8, -16, 26]].forEach(p => { g.beginPath(); g.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, 7); g.fill(); });
      });
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#2a1f5c'; g.lineWidth = 4;
      g.beginPath(); g.arc(46, 46, 26, 0, 7); g.fill(); g.stroke();
      g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; g.beginPath(); g.moveTo(46 + Math.cos(a) * 34, 46 + Math.sin(a) * 34); g.lineTo(46 + Math.cos(a) * 44, 46 + Math.sin(a) * 44); g.stroke(); }
      return L.canvas;
    })();

    /* ---- helpers ---- */
    const nOf = idx => idx < 0 ? RM.WHITE_N : COLORS[idx].n;
    const peakOf = idx => idx < 0 ? whitePeak : peaks[idx];
    const colorOf = idx => idx < 0 ? '#ffffff' : COLORS[idx].hex;
    const toXY = p => ({ x: C.x + p.x * R, y: C.y + p.y * R });
    function line(points, color, width, alpha) {
      ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.globalAlpha = 1;
    }
    function pathPoints(t, longExit) {
      const P1 = toXY(t.P1), P2 = toXY(t.P2), P3 = toXY(t.P3);
      return { start: { x: 0, y: P1.y }, P1, P2, P3, end: { x: P3.x + t.d3.x * longExit, y: P3.y + t.d3.y * longExit } };
    }
    const currentTrace = () => RM.trace(u, nOf(colorIdx));

    /* ---- controls ---- */
    const c = ui.controls;
    const heightSlider = addSlider(c, { label: 'Ray height', min: 2, max: 99, step: 1, value: Math.round(u * 100), fmt: v => v + '%', onInput: v => { u = v / 100; sweeping = false; } });
    c.append(h('span', { class: 'seg-label' }, 'Colour of the light'));
    const swatches = h('div', { class: 'swatches' }); c.append(swatches);
    const swBtns = [];
    function addSwatch(label, hex, idx) {
      const b = h('button', { class: 'swatch', type: 'button', 'aria-label': label, title: label, 'aria-pressed': String(idx === colorIdx), onclick: () => selectColor(idx) }, idx < 0 ? 'ALL' : '');
      b.style.setProperty('--c', hex); swatches.append(b); swBtns.push({ b, idx });
    }
    addSwatch('White light (all colours)', '#ffffff', -1);
    COLORS.forEach((col, i) => addSwatch(col.name, col.hex, i));
    const colorInfo = h('p', { class: 'hint' }); c.append(colorInfo);
    function selectColor(idx) {
      colorIdx = idx; bestSeen = 0;
      swBtns.forEach(s => s.b.setAttribute('aria-pressed', String(s.idx === idx)));
      colorInfo.textContent = idx < 0 ? 'White light: you will see all 7 colours split apart as the light leaves the drop.' :
        COLORS[idx].name + ' light bends with n = ' + COLORS[idx].n + '. Slide the ray to find its peak and collect it!';
    }
    selectColor(-1);
    const manyRow = h('div', { class: 'btn-row' }); c.append(manyRow);
    addSegmented(c, 'How many rays?', [{ label: '☝️ One ray', value: false }, { label: '🌟 Many rays', value: true }], false, v => { many = v; hoverBin = -1; });
    addSlider(c, { label: 'Number of rays (in "Many" mode)', min: 20, max: 120, step: 10, value: rayCount, onInput: v => { rayCount = v; } });
    addButton(manyRow, '▶️ Sweep for me', () => { u = 0.03; sweeping = true; heightSlider.set(3); });
    c.append(h('p', { class: 'hint' }, '👆 You can also drag on the big picture to move the ray up and down.'));

    /* ---- readout under the picture ---- */
    const readCard = h('div', { class: 'card' }); ui.under.append(readCard);
    const angleText = h('div', { class: 'bigangle' }, '0.0°'), noteText = h('div', { class: 'hint' }, ''), bestPill = h('span', { class: 'pill' }, 'Best so far: –');
    readCard.append(h('div', { class: 'readout-top' }, h('span', {}, '📐 Bend angle (how far from "straight back at the sun")'), bestPill), angleText, noteText);

    const histCard = h('div', { class: 'card' }); ui.under.append(histCard);
    histCard.append(h('h3', {}, '📊 Where does the light go?'));
    const hist = makeCanvas(800, 190, histCard, 'Bar graph: how many rays leave the raindrop at each angle');
    hist.canvas.style.cursor = 'pointer';
    histCard.append(h('p', { class: 'hint' }, 'Each bar counts the rays that leave at that angle. Turn on "Many rays", then click the tallest tower!'));

    const skyCard = h('div', { class: 'card' }); ui.under.append(skyCard);
    skyCard.append(h('h3', {}, '🌈 Your rainbow'));
    const sky = makeCanvas(800, 230, skyCard, 'A sky where the rainbow gets painted, one colour at a time');
    const skyHint = h('p', { class: 'hint' }, 'Collect each colour to paint it here. Red ends up on the outside and violet on the inside. Why? Look at their peak angles!');
    skyCard.append(skyHint);

    function drawSky() {
      const g = sky.ctx, w = 800, hh = 230;
      const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, '#8fd8ff'); s.addColorStop(1, '#eaf9ff');
      g.fillStyle = s; g.fillRect(0, 0, w, hh);
      const ordered = COLORS.map((col, i) => ({ col, i })).sort((a, b) => peaks[b.i] - peaks[a.i]);   // outside first
      g.lineCap = 'butt';
      for (const { col, i } of ordered) {
        const rad = 70 + (peaks[i] - 40) * 52;
        g.beginPath(); g.arc(400, 215, rad, Math.PI, 2 * Math.PI);
        if (collected[i]) { g.setLineDash([]); g.strokeStyle = col.hex; g.lineWidth = 15; g.globalAlpha = .95; }
        else { g.setLineDash([6, 7]); g.strokeStyle = 'rgba(42,31,92,.35)'; g.lineWidth = 2; g.globalAlpha = 1; }
        g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
      }
      g.fillStyle = '#35d494'; g.strokeStyle = '#2a1f5c'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, hh); g.lineTo(0, 205); g.quadraticCurveTo(200, 170, 400, 208); g.quadraticCurveTo(600, 170, 800, 205); g.lineTo(800, hh); g.fill(); g.stroke();
      g.font = '28px sans-serif'; g.textAlign = 'center';
      g.fillText('🧍', 400, 216);
      if (collected.every(Boolean)) { g.font = '700 22px Fredoka, system-ui, sans-serif'; g.fillStyle = '#2a1f5c'; g.fillText('🎉 Full rainbow! Red outside, violet inside.', 400, 40); }
    }
    drawSky();

    /* ---- histogram ---- */
    const BINS = 51, HX = 30, HW = 760, HB = 150, HMAX = 120;
    function computeBins() {
      const bins = new Array(BINS).fill(0), n = nOf(colorIdx);
      for (let k = 0; k < rayCount; k++) { const t = RM.trace((k + .5) / rayCount, n); if (t) bins[Math.min(BINS - 1, Math.max(0, Math.floor(t.psi)))]++; }
      return bins;
    }
    function drawHist() {
      const g = hist.ctx, w = 800, hh = 190;
      g.fillStyle = '#f4efff'; g.fillRect(0, 0, w, hh);
      g.strokeStyle = '#2a1f5c'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, hh - 3);
      g.textAlign = 'center'; g.font = '600 13px Fredoka, system-ui, sans-serif'; g.fillStyle = '#2a1f5c';
      const bw = HW / BINS;
      for (let a = 0; a <= 50; a += 10) g.fillText(a + '°', HX + a * bw, HB + 20);
      g.fillText('angle the light leaves at →', 400, hh - 8);
      g.beginPath(); g.moveTo(HX, HB); g.lineTo(HX + HW, HB); g.lineWidth = 3; g.stroke();
      if (!many) { g.font = '600 18px Fredoka, system-ui, sans-serif'; g.fillText('Turn on 🌟 Many rays to see where the light piles up', 400, 80); tower = null; return; }
      const bins = computeBins(), mx = Math.max(...bins);
      tower = { bins, mx };
      const found = ui.missions.done(1);
      bins.forEach((cnt, i) => {
        if (!cnt) return;
        const bh = cnt / mx * HMAX, x = HX + i * bw;
        g.fillStyle = (found && cnt === mx) ? '#ff4f9a' : (colorIdx < 0 ? '#8b5cf6' : colorOf(colorIdx));
        g.globalAlpha = i === hoverBin ? 1 : .88; g.fillRect(x + 1, HB - bh, bw - 2, bh); g.globalAlpha = 1;
        g.strokeStyle = '#2a1f5c'; g.lineWidth = 2; g.strokeRect(x + 1, HB - bh, bw - 2, bh);
        if (found && cnt === mx) { g.fillStyle = '#2a1f5c'; g.font = '700 15px Fredoka, system-ui, sans-serif'; g.fillText('pile-up! ' + cnt + ' rays', x + bw / 2, HB - bh - 8); }
      });
      if (hoverBin >= 0 && bins[hoverBin] != null) {
        g.fillStyle = '#2a1f5c'; g.font = '600 14px Fredoka, system-ui, sans-serif';
        g.fillText(hoverBin + '–' + (hoverBin + 1) + '°: ' + bins[hoverBin] + ' rays', Math.min(720, Math.max(80, HX + hoverBin * bw)), 20);
      }
    }
    const binAt = e => { const p = hist.toLocal(e); const b = Math.floor((p.x - HX) / (HW / BINS)); return (b >= 0 && b < BINS) ? b : -1; };
    hist.canvas.addEventListener('pointermove', e => { hoverBin = binAt(e); });
    hist.canvas.addEventListener('pointerleave', () => { hoverBin = -1; });
    hist.canvas.addEventListener('pointerdown', e => {
      if (!many || !tower) { toast('Turn on "Many rays" first 🌟'); return; }
      const b = binAt(e); if (b < 0) return;
      if (tower.bins[b] === tower.mx) { ui.missions.complete(1); toast('📈 Yes! Lots of rays leave at ' + b + '–' + (b + 1) + '°, right near the 42° peak.'); }
      else toast('Not that one. Look for the tallest tower! 🏗️');
    });

    /* ---- the big picture ---- */
    function drawScene() {
      ctx.drawImage(bg, 0, 0, W, H);
      // the drop
      const fill = ctx.createRadialGradient(C.x - 40, C.y - 40, 10, C.x, C.y, R);
      fill.addColorStop(0, 'rgba(255,255,255,.9)'); fill.addColorStop(1, 'rgba(110,200,255,.7)');
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(C.x, C.y, R, 0, 7); ctx.fill();

      if (many) {                                                  // a whole fan of rays
        for (let k = 0; k < rayCount; k++) {
          const t = RM.trace((k + .5) / rayCount, nOf(colorIdx)); if (!t) continue;
          const p = pathPoints(t, 300);
          line([p.start, p.P1, p.P2, p.P3, p.end], colorIdx < 0 ? '#ffffff' : colorOf(colorIdx), 1.6, .55);
        }
      }
      const t = currentTrace();
      if (t) {
        const p = pathPoints(t, 330);
        line([p.start, p.P1], '#fff3a0', 9, .35); line([p.start, p.P1], '#ffe14a', 4, 1);   // sunlight in
        if (colorIdx < 0) {                                        // white light: show all 7 colours splitting
          COLORS.forEach(col => {
            const tc = RM.trace(u, col.n); if (!tc) return; const q = pathPoints(tc, 330);
            line([q.P1, q.P2, q.P3, q.end], col.hex, 3, .95);
          });
        } else {
          const col = COLORS[colorIdx].hex;
          line([p.P1, p.P2, p.P3, p.end], col, 11, .28); line([p.P1, p.P2, p.P3, p.end], col, 4.5, 1);
        }
        // angle arc at the exit point
        const a1 = Math.PI, a2 = Math.atan2(t.d3.y, t.d3.x), diff = Math.atan2(Math.sin(a1 - a2), Math.cos(a1 - a2));
        ctx.setLineDash([7, 7]); ctx.strokeStyle = '#2a1f5c'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(p.P3.x, p.P3.y); ctx.lineTo(p.P3.x - 130, p.P3.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.P3.x, p.P3.y, 52, a2, a1, diff < 0); ctx.stroke();
        ctx.fillStyle = '#2a1f5c'; ctx.font = '700 20px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(t.psi.toFixed(1) + '°', p.P3.x - 62, p.P3.y + 30);
        // the drag handle
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1f5c'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(p.P1.x, p.P1.y, 14, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2a1f5c'; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↕', p.P1.x, p.P1.y + 1); ctx.textBaseline = 'alphabetic';
      }
      ctx.strokeStyle = '#2a1f5c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(C.x, C.y, R, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(C.x - 70, C.y - 60, 16, 3.5, 4.6); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      ctx.fillStyle = '#2a1f5c'; ctx.font = '600 16px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('sunlight →', 78, 26); ctx.fillText('a raindrop (zoomed in a lot!)', C.x - 20, 24);
      ctx.fillText('"straight back at the sun"', 20, H - 20);
    }

    /* ---- dragging the ray on the big picture ---- */
    function dragTo(e) {
      const p = scene.toLocal(e);
      u = Math.max(0.02, Math.min(0.99, (C.y - p.y) / R)); sweeping = false; heightSlider.set(Math.round(u * 100));
    }
    scene.canvas.addEventListener('pointerdown', e => { dragging = true; scene.canvas.setPointerCapture(e.pointerId); dragTo(e); });
    scene.canvas.addEventListener('pointermove', e => { if (dragging) dragTo(e); });
    scene.canvas.addEventListener('pointerup', () => { dragging = false; });
    scene.canvas.addEventListener('pointercancel', () => { dragging = false; });

    function frame(dt) {
      if (sweeping) { u += dt * 0.2; if (u >= 0.99) { u = 0.99; sweeping = false; } heightSlider.set(Math.round(u * 100)); }
      const t = currentTrace();
      if (t) {
        bestSeen = Math.max(bestSeen, t.psi);
        angleText.textContent = t.psi.toFixed(1) + '°';
        bestPill.textContent = 'Best so far: ' + bestSeen.toFixed(1) + '°';
        const nearPeak = t.psi >= peakOf(colorIdx) - 0.15;
        noteText.textContent = nearPeak ? '🌟 That is the peak! No ray can bend the light further than this.' : (t.psi > peakOf(colorIdx) - 2 ? 'So close... keep sliding!' : 'Slide the ray up and down. Where does the angle get biggest?');
        if (nearPeak) ui.missions.complete(0);
        if (colorIdx >= 0 && t.psi >= peaks[colorIdx] - 0.12 && !collected[colorIdx]) {
          collected[colorIdx] = true; drawSky();
          swBtns.find(s => s.idx === colorIdx).b.classList.add('got');
          const got = collected.filter(Boolean).length;
          toast('🎨 ' + COLORS[colorIdx].name + ' collected! Its peak is ' + peaks[colorIdx].toFixed(1) + '° (' + got + '/7)');
          if (got === 7) { ui.missions.complete(2); }
        }
      }
      drawScene(); drawHist();
    }
    const loop = makeLoop(frame);

    return {
      start() { loop.start(); }, stop() { loop.stop(); },
      debug: { setU(v) { u = v; heightSlider.set(Math.round(v * 100)); }, pick: selectColor, many(v) { many = v; }, peaks, whitePeak,
               get: () => ({ u, collected: collected.slice(), bestSeen, tower }) }
    };
  }
});
