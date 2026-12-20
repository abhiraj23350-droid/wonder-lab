/* holo.js: a tiny home-made 3D engine for glowing "hologram" models. No libraries!
   How it works:
   1. A 3D shape is just a cloud of dots, each with an x, y, z position.
   2. To draw it we spin every dot (yaw = left/right turn, pitch = up/down tilt),
      then squash 3D into 2D with a simple perspective formula (far dots look smaller).
   3. Each dot is drawn as a soft glowing blob, and glows add up. That gives the hologram look.
   4. To "touch" a part, we find the dot closest to your finger (preferring dots in front). */

(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= point makers (they build the 3D shapes) ================= */

  /* a small repeatable random number generator, so shapes look the same every time */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* n directions spread evenly over a sphere (the "sunflower" trick) */
  function sphereDirs(n) {
    const out = [], g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = g * i;
      out.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    return out;
  }

  /* dots on the skin of an ellipsoid (a stretched ball). tweak(dx,dy,dz) can bend each dot. */
  function ellipsoid(n, c, r, tweak) {
    const out = [];
    for (const d of sphereDirs(n)) {
      let s = 1;
      if (tweak) { s = tweak(d[0], d[1], d[2]); if (s == null) continue; }
      out.push([c[0] + d[0] * r[0] * s, c[1] + d[1] * r[1] * s, c[2] + d[2] * r[2] * s]);
    }
    return out;
  }

  /* smooth curve through a list of 3D points (Catmull-Rom spline) */
  function catmull(path, k) {
    const out = [];
    for (let i = 0; i < path.length - 1; i++) {
      const p0 = path[Math.max(i - 1, 0)], p1 = path[i], p2 = path[i + 1], p3 = path[Math.min(i + 2, path.length - 1)];
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        out.push([0, 1, 2].map(a => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
      }
    }
    out.push(path[path.length - 1].slice(0, 3));
    return out;
  }

  /* evenly spaced points along a bendy line */
  function resample(points, step) {
    const out = [points[0]]; let carry = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (seg === 0) continue;
      let s = step - carry;
      while (s <= seg) { const f = s / seg; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); s += step; }
      carry = seg - (s - step);
    }
    return out;
  }

  /* a pipe (blood vessel, brain stem...) around a bendy centre line. radius can be a number or a function of 0..1 */
  function tube(path, radius, o) {
    o = o || {};
    const line = resample(catmull(path, o.smooth || 10), o.step || 0.045), ring = o.ring || 9, out = [];
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let hx = 0, hy = 1, hz = 0; if (Math.abs(ty) > 0.9) { hx = 1; hy = 0; }
      let nx = ty * hz - tz * hy, ny = tz * hx - tx * hz, nz = tx * hy - ty * hx;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const rad = typeof radius === 'function' ? radius(i / Math.max(1, line.length - 1)) : radius;
      for (let k = 0; k < ring; k++) {
        const ang = k / ring * TAU + i * 0.7, cs = Math.cos(ang) * rad, sn = Math.sin(ang) * rad;
        out.push([line[i][0] + nx * cs + bx * sn, line[i][1] + ny * cs + by * sn, line[i][2] + nz * cs + bz * sn]);
      }
    }
    return out;
  }

  /* just the dots along a line (no thickness) */
  function line(path, step) { return resample(catmull(path, 8), step || 0.04); }

  /* a flat ring with optional spokes: the shape of a heart valve */
  function valve(c, normal, radius, spokes) {
    let [nx, ny, nz] = normal; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    let hx = 0, hy = 1, hz = 0; if (Math.abs(ny) > 0.9) { hx = 1; hy = 0; }
    let ux = ny * hz - nz * hy, uy = nz * hx - nx * hz, uz = nx * hy - ny * hx;
    const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const at = (a, r) => [c[0] + (ux * Math.cos(a) + vx * Math.sin(a)) * r, c[1] + (uy * Math.cos(a) + vy * Math.sin(a)) * r, c[2] + (uz * Math.cos(a) + vz * Math.sin(a)) * r];
    const out = [];
    for (let i = 0; i < 30; i++) out.push(at(i / 30 * TAU, radius));
    for (let s = 0; s < spokes; s++) for (let j = 0; j <= 6; j++) out.push(at(s / spokes * TAU + 0.5, radius * j / 6));
    return out;
  }

  /* a small fuzzy ball of dots */
  function blob(c, r, n, seed) {
    const R = rng(seed || 3), out = [], dirs = sphereDirs(n);
    for (let i = 0; i < n; i++) {
      const d = dirs[i], k = Math.cbrt(R());
      out.push([c[0] + d[0] * r * k, c[1] + d[1] * r * k, c[2] + d[2] * r * k]);
    }
    return out;
  }

  /* ================= soft glowing dot pictures ================= */
  const spriteCache = {};
  function sprite(rgb) {
    const key = rgb.join(',');
    if (spriteCache[key]) return spriteCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.16, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.95)');
    gr.addColorStop(0.5, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.26)');
    gr.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    return (spriteCache[key] = c);
  }
  const roundRect = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };

  /* ================= the hologram itself ================= */
  function create(L, opts) {
    opts = opts || {};
    const W = L.w, H = L.h, ctx = L.ctx;
    const holo = {
      parts: [], yaw: opts.yaw || 0, pitch: opts.pitch == null ? 0.2 : opts.pitch, size: 1,
      f: opts.f || 180, cam: 4.2, cx: W / 2, cy: opts.cy || H / 2 - 6,
      pivot: opts.pivot || [0, 0, 0], baseY: opts.baseY == null ? -1.3 : opts.baseY, baseR: opts.baseR || 1.3,
      selected: null, hover: null, xray: false, labels: true, auto: true, time: 0, lastTouch: -99,
      tween: null, spun: 0, tags: [], onBefore: null, onAfter: null, onSelect: opts.onSelect || null, W, H
    };
    let cyaw = 1, syaw = 0, cpit = 1, spit = 0;
    const tmp = { x: 0, y: 0, k: 1, z: 0, t: 0 };
    const setCam = () => { cyaw = Math.cos(holo.yaw); syaw = Math.sin(holo.yaw); cpit = Math.cos(holo.pitch); spit = Math.sin(holo.pitch); };

    /* 3D point (already centred) -> screen. Fills and returns o: {x, y, k (size factor), z (depth), t (0..1 nearness)} */
    function projRel(x, y, z, o) {
      const x1 = x * cyaw + z * syaw, z1 = -x * syaw + z * cyaw;
      const y2 = y * cpit - z1 * spit, z2 = y * spit + z1 * cpit;
      const k = holo.f * holo.cam / (holo.cam - z2);
      o.x = holo.cx + x1 * k; o.y = holo.cy - y2 * k; o.k = k / holo.f; o.z = z2;
      o.t = clamp(0.5 + z2 / 2.4, 0, 1);
      return o;
    }
    holo.proj = function (x, y, z, o) {
      o = o || tmp;
      return projRel((x - holo.pivot[0]) * holo.size, (y - holo.pivot[1]) * holo.size, (z - holo.pivot[2]) * holo.size, o);
    };

    holo.add = function (p) {
      const flat = (p.pts.length && typeof p.pts[0] !== 'number') ? p.pts.flat() : p.pts;
      p.pts = Float32Array.from(flat); p.n = p.pts.length / 3;
      if (!p.center) { let a = 0, b = 0, c = 0; for (let i = 0; i < p.n; i++) { a += p.pts[3 * i]; b += p.pts[3 * i + 1]; c += p.pts[3 * i + 2]; } p.center = [a / p.n, b / p.n, c / p.n]; }
      p.scale = 1; p.boost = 1; p.alpha = p.alpha == null ? 1 : p.alpha; p.size = p.size || 11;
      p.twinkle = p.twinkle == null ? 0.25 : p.twinkle; p.label = p.label || 'always';
      p.sx = new Float32Array(p.n); p.sy = new Float32Array(p.n); p.st = new Float32Array(p.n);
      p.sprite = sprite(p.rgb);
      holo.parts.push(p); return p;
    };
    holo.get = id => holo.parts.find(p => p.id === id);
    const visible = p => !p.hidden && (!p.inner || holo.xray);

    /* turn smoothly to a new view */
    holo.goTo = function (yaw, pitch, dur) {
      const dy = ((yaw - holo.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
      holo.tween = { y0: holo.yaw, dy, p0: holo.pitch, dp: pitch - holo.pitch, t: 0, d: dur || 0.8 };
      holo.lastTouch = holo.time;
    };

    holo.update = function (dt) {
      holo.time += dt;
      if (holo.tween) {
        const tw = holo.tween; tw.t += dt / tw.d;
        const k = clamp(tw.t, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        holo.yaw = tw.y0 + tw.dy * e; holo.pitch = tw.p0 + tw.dp * e;
        if (tw.t >= 1) holo.tween = null;
      } else if (holo.auto && !reduce && !holo.selected && holo.time - holo.lastTouch > 2.5) {
        holo.yaw += dt * 0.32;
      }
    };

    /* ---------- pretty background, drawn once ---------- */
    const bg = (() => {
      const B = makeLayer(W, H), g = B.ctx;
      const gr = g.createRadialGradient(W / 2, H * 0.55, 20, W / 2, H * 0.55, W * 0.75);
      gr.addColorStop(0, '#0b3a5e'); gr.addColorStop(0.55, '#051b34'); gr.addColorStop(1, '#020812');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(120,230,255,0.18)';
      for (let x = 20; x < W; x += 40) for (let y = 20; y < H; y += 40) g.fillRect(x, y, 2, 2);
      return B.canvas;
    })();
    const scan = (() => {
      const S = makeLayer(W, H), g = S.ctx;
      g.fillStyle = 'rgba(120,255,255,0.045)';
      for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
      const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      return S.canvas;
    })();

    /* ---------- the glowing projector plate under the model ---------- */
    const q = { x: 0, y: 0, k: 1, z: 0, t: 0 };
    function ringPath(R, y) {
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = i / 72 * TAU; projRel(Math.cos(a) * R, y, Math.sin(a) * R, q);
        if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
      }
    }
    function drawBase(t) {
      const y = holo.baseY - holo.pivot[1], R = holo.baseR;
      ctx.globalCompositeOperation = 'source-over';
      // the light beam going up
      let lx0 = 1e9, lx1 = -1e9, tx0 = 1e9, tx1 = -1e9, ty = 0, by = 0;
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * TAU; projRel(Math.cos(a) * R, y, Math.sin(a) * R, q); lx0 = Math.min(lx0, q.x); lx1 = Math.max(lx1, q.x); by = q.y;
        projRel(Math.cos(a) * R * 0.75, -y * 0.9, Math.sin(a) * R * 0.75, q); tx0 = Math.min(tx0, q.x); tx1 = Math.max(tx1, q.x); ty = q.y;
      }
      const beam = ctx.createLinearGradient(0, by, 0, ty);
      beam.addColorStop(0, 'rgba(90,230,255,0.22)'); beam.addColorStop(1, 'rgba(90,230,255,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(lx0, by); ctx.lineTo(lx1, by); ctx.lineTo(tx1, ty); ctx.lineTo(tx0, ty); ctx.closePath(); ctx.fill();
      // plate + rings
      ringPath(R, y); ctx.fillStyle = 'rgba(70,210,255,0.10)'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(110,235,255,0.85)'; ringPath(R, y); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,235,255,0.45)'; ringPath(R * 0.78, y); ctx.stroke();
      ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(110,235,255,0.5)'; ringPath(R * 1.14, y); ctx.stroke(); ctx.setLineDash([]);
      // little tick marks that slowly turn
      ctx.strokeStyle = 'rgba(160,245,255,0.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU + t * 0.25;
        projRel(Math.cos(a) * R, y, Math.sin(a) * R, q); const x0 = q.x, y0 = q.y;
        projRel(Math.cos(a) * R * 1.07, y, Math.sin(a) * R * 1.07, q);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }

    /* ---------- the dots ---------- */
    function drawPoints(t) {
      const flick = reduce ? 1 : 0.94 + 0.06 * Math.sin(t * 29) * Math.sin(t * 3.3);
      const anySel = !!holo.selected, size = holo.size, pv = holo.pivot;
      ctx.globalCompositeOperation = 'lighter';
      for (const p of holo.parts) {
        if (!visible(p)) continue;
        let mult = p.alpha * p.boost * flick, sz = p.size;
        if (holo.xray && !p.inner) { mult *= 0.2; sz *= 0.75; }
        else if (holo.xray && p.inner) { mult *= 1.25; }
        else if (anySel) mult *= (p === holo.selected ? 1.25 : 0.5);
        if (p === holo.selected) { sz *= 1.25 + 0.15 * Math.sin(t * 5); mult *= 1.1; }
        else if (p === holo.hover) { sz *= 1.2; mult *= 1.3; }
        const pts = p.pts, c = p.center, ps = p.scale, spr = p.sprite, tw = p.twinkle;
        for (let i = 0; i < p.n; i++) {
          let x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
          if (ps !== 1) { x = c[0] + (x - c[0]) * ps; y = c[1] + (y - c[1]) * ps; z = c[2] + (z - c[2]) * ps; }
          projRel((x - pv[0]) * size, (y - pv[1]) * size, (z - pv[2]) * size, q);
          p.sx[i] = q.x; p.sy[i] = q.y; p.st[i] = q.t;
          const s = sz * (0.55 + 0.9 * q.t) * q.k;
          const a = (0.22 + 0.78 * q.t) * mult * (1 - tw + tw * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.93)));
          ctx.globalAlpha = a > 1 ? 1 : a;
          ctx.drawImage(spr, q.x - s / 2, q.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- name tags ---------- */
    const a1 = { x: 0, y: 0, k: 1, z: 0, t: 0 }, a2 = { x: 0, y: 0, k: 1, z: 0, t: 0 };
    function drawLabels() {
      ctx.font = '600 14px Fredoka, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      const items = [];
      for (const p of holo.parts) {
        if (!p.anchor || !visible(p)) continue;
        const sel = p === holo.selected;
        if (!sel) {
          if (!holo.labels) continue;
          if (p.label === 'selected') continue;
          if (p.label === 'xray' && !holo.xray) continue;
          if (holo.xray && !p.inner) continue;
        }
        let an = p.anchor, o = holo.proj(an[0], an[1], an[2], a1);
        if (p.sym) { const o2 = holo.proj(-an[0], an[1], an[2], a2); if (o2.z > o.z) { o = o2; } }
        const dx = o.x - holo.cx, dy = o.y - holo.cy, len = Math.hypot(dx, dy) || 1;
        const w = ctx.measureText(p.name).width + 18;
        items.push({ p, sel, ax: o.x, ay: o.y, x: o.x + dx / len * 44, y: o.y + dy / len * 30, w, behind: o.z < -0.3 });
      }
      items.sort((a, b) => a.y - b.y);
      for (let pass = 0; pass < 4; pass++) for (let i = 1; i < items.length; i++) for (let j = 0; j < i; j++) {
        const A = items[j], B = items[i];
        if (Math.abs(A.x - B.x) < (A.w + B.w) / 2 + 4 && Math.abs(A.y - B.y) < 24) B.y = A.y + 24;
      }
      holo.tags = [];
      for (const it of items) {
        it.x = clamp(it.x, it.w / 2 + 4, W - it.w / 2 - 4); it.y = clamp(it.y, 16, H - 16);
        holo.tags.push({ p: it.p, x: it.x, y: it.y, w: it.w });
        const col = 'rgb(' + it.p.rgb.join(',') + ')';
        ctx.globalAlpha = it.behind ? 0.4 : 1;
        ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(it.ax, it.ay); ctx.lineTo(it.x, it.y); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(it.ax, it.ay, 3.5, 0, TAU); ctx.fill();
        roundRect(ctx, it.x - it.w / 2, it.y - 12, it.w, 24, 12);
        ctx.fillStyle = it.sel ? col : 'rgba(4,20,40,0.88)'; ctx.fill();
        ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = it.sel ? '#04142a' : '#fff'; ctx.fillText(it.p.name, it.x, it.y + 1);
      }
      ctx.globalAlpha = 1;
    }

    holo.draw = function (t) {
      setCam();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.drawImage(bg, 0, 0, W, H);
      drawBase(t);
      if (holo.onBefore) holo.onBefore(ctx, holo, t);
      drawPoints(t);
      if (holo.onAfter) { ctx.globalCompositeOperation = 'lighter'; holo.onAfter(ctx, holo, t); ctx.globalAlpha = 1; }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      drawLabels();
      ctx.drawImage(scan, 0, 0, W, H);
      if (!reduce) {
        const by = ((t * 70) % (H + 80)) - 40, gr = ctx.createLinearGradient(0, by - 30, 0, by + 30);
        gr.addColorStop(0, 'rgba(130,255,255,0)'); gr.addColorStop(0.5, 'rgba(130,255,255,0.08)'); gr.addColorStop(1, 'rgba(130,255,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, by - 30, W, 60);
      }
    };

    /* ---------- touching: which part is under the finger? ---------- */
    holo.pick = function (px, py) {
      let best = null, bs = 1e9;
      for (const p of holo.parts) {
        if (!visible(p) || p.unpickable) continue;
        const bonus = ((holo.xray && p.inner) ? 700 : 0) + (p.n < 300 ? 60 : 0);   // hidden and tiny parts are easier to hit
        for (let i = 0; i < p.n; i++) {
          const dx = p.sx[i] - px, dy = p.sy[i] - py, d2 = dx * dx + dy * dy;
          if (d2 > 900) continue;
          const score = d2 - 90 * p.st[i] - bonus;   // closest dot wins; being in front only breaks near-ties
          if (score < bs) { bs = score; best = p; }
        }
      }
      return best;
    };

    /* ---------- dragging to spin, tapping to select ---------- */
    const cv = L.canvas; cv.style.cursor = 'grab';
    let down = null;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, moved: 0 };
      holo.tween = null; holo.lastTouch = holo.time; cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
        const sc = W / cv.getBoundingClientRect().width;
        holo.yaw += dx * sc * 0.009; holo.spun += Math.abs(dx * sc * 0.009);
        holo.pitch = clamp(holo.pitch + dy * sc * 0.007, -1.5, 1.5); holo.lastTouch = holo.time;
      } else {
        const p = L.toLocal(e); holo.hover = holo.pick(p.x, p.y); cv.style.cursor = holo.hover ? 'pointer' : 'grab';
      }
    });
    const endDrag = e => {
      if (down && down.moved < 6 && e.type === 'pointerup') {
        const p = L.toLocal(e);
        const tag = (holo.tags || []).find(t => Math.abs(p.x - t.x) < t.w / 2 && Math.abs(p.y - t.y) < 13);   // tapping a name tag works too
        const part = tag ? tag.p : holo.pick(p.x, p.y);
        if (part) { holo.selected = part; if (holo.onSelect) holo.onSelect(part); }
      }
      down = null; cv.style.cursor = holo.hover ? 'pointer' : 'grab';
    };
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('pointerleave', () => { holo.hover = null; });

    holo.select = function (p) { holo.selected = p; if (holo.onSelect) holo.onSelect(p); };
    return holo;
  }

  /* ================= small helpers shared by Brain and Heart ================= */

  /* look up a value for any age in a table (straight lines between the table's points) */
  function lerpTable(ages, vals, age) {
    if (age <= ages[0]) return vals[0];
    for (let i = 1; i < ages.length; i++) {
      if (age <= ages[i]) { const f = (age - ages[i - 1]) / (ages[i] - ages[i - 1]); return vals[i - 1] + (vals[i] - vals[i - 1]) * f; }
    }
    return vals[vals.length - 1];
  }
  const ageName = a => a < 1 ? '👶 Newborn' : a <= 1 ? '👶 Baby' : a <= 4 ? '🧒 Toddler' : a <= 12 ? '🧒 Kid' : a <= 19 ? '🧑 Teen' : a <= 59 ? '🧑 Adult' : '🧓 Senior';
  const fmtAge = a => a === 0 ? 'Newborn' : a === 1 ? '1 year' : a + ' years';
  const fmtNum = n => Math.round(n).toLocaleString('en-US');

  /* the clickable "weight by age" bar chart (plain HTML, no canvas) */
  const BAR_AGES = [0, 1, 5, 10, 15, 20, 40, 60, 80];
  function ageBars(parent, table, unit, onPick) {
    const wrap = h('div', { class: 'agebars', role: 'group', 'aria-label': 'Weight at different ages. Tap a bar to jump to that age.' });
    const max = Math.max(...table.vals), cols = [];
    BAR_AGES.forEach(age => {
      const v = lerpTable(table.ages, table.vals, age);
      const bar = h('i'); bar.style.height = Math.max(6, v / max * 100) + '%';
      const col = h('button', { class: 'agebar', type: 'button', onclick: () => onPick(age), 'aria-label': fmtAge(age) + ': ' + fmtNum(v) + ' ' + unit },
        h('span', { class: 'agebar-val' }, fmtNum(v)), h('div', { class: 'agebar-col' }, bar), h('span', { class: 'agebar-age' }, age === 0 ? 'Born' : age + 'y'));
      wrap.append(col); cols.push({ age, col });
    });
    parent.append(wrap);
    return {
      update(age) {
        let best = cols[0], bd = 1e9;
        cols.forEach(c => { const d = Math.abs(c.age - age); if (d < bd) { bd = d; best = c; } });
        cols.forEach(c => c.col.classList.toggle('on', c === best));
      }
    };
  }

  /* fills a card with a part's facts */
  function renderInfo(box, info, rgb) {
    box.innerHTML = '';
    box.style.setProperty('--pc', rgb ? 'rgb(' + rgb.join(',') + ')' : 'var(--accent)');
    box.append(
      h('div', { class: 'info-head' }, h('span', { class: 'info-emoji' }, info.emoji), h('div', {}, h('h3', {}, info.name), h('p', { class: 'info-tag' }, info.tag))),
      h('ul', { class: 'info-list' }, info.does.map(t => h('li', {}, t))),
      h('p', { class: 'info-real' }, h('b', {}, '📌 In real life: '), info.real),
      h('p', { class: 'info-fun' }, h('b', {}, '🤯 Fun fact: '), info.fun),
    );
    if (info.stat) box.append(h('p', { class: 'info-stat' }, '⚖️ ' + info.stat));
  }

  root.Holo = { create, rng, sphereDirs, ellipsoid, catmull, resample, tube, line, valve, blob, lerpTable, ageName, fmtAge, fmtNum, ageBars, renderInfo, sprite, BAR_AGES };
})(window);
