/* antsim.js: the ant brain. No drawing here, only rules.
   Every ant follows the SAME 5 tiny rules. Nobody tells them where the short path is. */
(function (root) {
  const W = 800, H = 480, CELL = 10, GW = W / CELL, GH = H / CELL;
  const NEST = { x: 90, y: 190, r: 34 };
  const FOOD = { x: 710, y: 190, r: 30 };
  const WALL_COL = 40;                 // the big rock wall sits in columns 39-40
  const DOOR_A = { r0: 16, r1: 22 };   // short door (rows)  -> y 160..230
  const DOOR_B = { r0: 42, r1: 46 };   // long door  (rows)  -> y 420..470

  function createAntSim() {
    const sim = {
      W, H, CELL, GW, GH, NEST, FOOD, WALL_COL, DOOR_A, DOOR_B,
      wall: new Uint8Array(GW * GH),      // 0 = free, 1 = player wall, 2 = rock
      home: new Float32Array(GW * GH),    // "this way to the nest" smell
      food: new Float32Array(GW * GH),    // "this way to the food" smell
      ants: [], delivered: 0, trips: [], time: 0,
      evap: 0.0015, count: 100, sinceBlock: { A: 0, B: 0 }
    };
    const idx = (cx, cy) => cy * GW + cx;
    sim.idx = idx;

    sim.resetWalls = function () {
      sim.wall.fill(0);
      for (let r = 0; r < GH; r++) {
        const inA = r >= DOOR_A.r0 && r <= DOOR_A.r1;
        const inB = r >= DOOR_B.r0 && r <= DOOR_B.r1;
        if (!inA && !inB) { sim.wall[idx(WALL_COL - 1, r)] = 2; sim.wall[idx(WALL_COL, r)] = 2; }
      }
    };
    sim.clearPlayerWalls = function () { for (let i = 0; i < sim.wall.length; i++) if (sim.wall[i] === 1) sim.wall[i] = 0; };

    sim.reset = function (keepWalls) {
      if (!keepWalls) sim.resetWalls();
      sim.home.fill(0); sim.food.fill(0);
      sim.delivered = 0; sim.trips = []; sim.time = 0; sim.sinceBlock = { A: 0, B: 0 };
      sim.ants = [];
      for (let i = 0; i < sim.count; i++) sim.ants.push(newAnt());
    };
    function newAnt() {
      const a = Math.random() * Math.PI * 2, d = Math.random() * NEST.r;
      return { x: NEST.x + Math.cos(a) * d, y: NEST.y + Math.sin(a) * d, ang: Math.random() * Math.PI * 2,
               carry: false, str: 1, door: null };
    }
    sim.setCount = function (n) {
      sim.count = n;
      while (sim.ants.length < n) sim.ants.push(newAnt());
      while (sim.ants.length > n) sim.ants.pop();
    };
    sim.paint = function (px, py, radius, value) {          // value 1 = wall, 0 = erase
      const cx0 = Math.floor((px - radius) / CELL), cx1 = Math.floor((px + radius) / CELL);
      const cy0 = Math.floor((py - radius) / CELL), cy1 = Math.floor((py + radius) / CELL);
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
        if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) continue;
        const dx = (cx + .5) * CELL - px, dy = (cy + .5) * CELL - py;
        if (dx * dx + dy * dy > radius * radius) continue;
        const i = idx(cx, cy);
        if (sim.wall[i] === 2) continue;                      // rocks never change
        if (value === 1 && (Math.hypot(dx + px - NEST.x, dy + py - NEST.y) < NEST.r + 6 ||
                            Math.hypot(dx + px - FOOD.x, dy + py - FOOD.y) < FOOD.r + 6)) continue;
        sim.wall[i] = value;
        if (value === 1) { sim.home[i] = 0; sim.food[i] = 0; }
      }
    };
    sim.isBlocked = function (door) {                         // is every cell of a door walled up?
      for (let r = door.r0; r <= door.r1; r++) {
        let open = false;
        for (let c = WALL_COL - 1; c <= WALL_COL; c++) if (sim.wall[idx(c, r)] === 0) open = true;
        if (open) return false;
      }
      return true;
    };
    sim.shortShare = function (n) {                           // share of the last n trips that used door A
      const t = sim.trips.slice(-n); if (!t.length) return null;
      return t.filter(d => d === 'A').length / t.length;
    };

    function sample(layer, x, y) {                            // smell strength around a point
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      if (cx < 1 || cy < 1 || cx >= GW - 1 || cy >= GH - 1) return -1;
      if (sim.wall[idx(cx, cy)]) return -1;
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += layer[idx(cx + dx, cy + dy)];
      return s;
    }

    sim.step = function () {
      sim.time += 1 / 60;
      const keep = 1 - sim.evap;
      for (let i = 0; i < sim.home.length; i++) { sim.home[i] *= keep; sim.food[i] *= keep; }

      for (const a of sim.ants) {
        // if the player just built a wall on top of this ant, push it back out
        let ccx = Math.floor(a.x / CELL), ccy = Math.floor(a.y / CELL);
        if (ccx >= 0 && ccy >= 0 && ccx < GW && ccy < GH && sim.wall[idx(ccx, ccy)]) {
          for (let k = 0; k < 30; k++) {
            a.x -= Math.cos(a.ang) * 3; a.y -= Math.sin(a.ang) * 3;
            ccx = Math.floor(a.x / CELL); ccy = Math.floor(a.y / CELL);
            if (ccx < 0 || ccy < 0 || ccx >= GW || ccy >= GH || !sim.wall[idx(ccx, ccy)]) break;
          }
          a.x = Math.min(W - 2, Math.max(2, a.x)); a.y = Math.min(H - 2, Math.max(2, a.y));
          a.ang += Math.PI * (0.5 + Math.random());
        }
        // RULE 1: smell ahead (searching ants follow FOOD smell, carrying ants follow HOME smell)
        const layer = a.carry ? sim.home : sim.food;
        const L = sample(layer, a.x + Math.cos(a.ang - 0.7) * 16, a.y + Math.sin(a.ang - 0.7) * 16);
        const C = sample(layer, a.x + Math.cos(a.ang) * 16,       a.y + Math.sin(a.ang) * 16);
        const R = sample(layer, a.x + Math.cos(a.ang + 0.7) * 16, a.y + Math.sin(a.ang + 0.7) * 16);
        const best = Math.max(L, C, R);
        if (best > 0.05) {
          if (C >= L && C >= R) a.ang += (Math.random() - 0.5) * 0.15;
          else if (L > R) a.ang -= 0.25; else a.ang += 0.25;
        }
        // RULE 2: wiggle a little, so new ideas get tried
        a.ang += (Math.random() - 0.5) * 0.45;
        // RULE 3: if the goal is close, walk straight to it
        const g = a.carry ? NEST : FOOD, dxg = g.x - a.x, dyg = g.y - a.y;
        if (dxg * dxg + dyg * dyg < 70 * 70) {
          const want = Math.atan2(dyg, dxg);
          let d = want - a.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
          a.ang += d * 0.25;
        }
        // move (bounce off walls)
        const nx = a.x + Math.cos(a.ang) * 2.2, ny = a.y + Math.sin(a.ang) * 2.2;
        const cx = Math.floor(nx / CELL), cy = Math.floor(ny / CELL);
        if (cx < 0 || cy < 0 || cx >= GW || cy >= GH || sim.wall[idx(cx, cy)]) {
          a.ang += (Math.random() < 0.5 ? -1 : 1) * (Math.PI / 2 + Math.random() * 0.8);
        } else {
          const px = a.x; a.x = nx; a.y = ny;
          if (a.carry && px >= WALL_COL * CELL && a.x < WALL_COL * CELL)   // crossed the wall line heading home
            a.door = Math.abs(a.y - 195) < 45 ? 'A' : 'B';
        }
        // RULE 4: leave smell behind (weaker the longer ago you left home/food)
        const ci = idx(Math.min(GW - 1, Math.max(0, Math.floor(a.x / CELL))), Math.min(GH - 1, Math.max(0, Math.floor(a.y / CELL))));
        const layerOut = a.carry ? sim.food : sim.home;
        layerOut[ci] = Math.min(6, layerOut[ci] + a.str * 0.35);
        a.str *= 0.9965;
        // RULE 5: pick up food / drop it at the nest
        if (!a.carry && Math.hypot(a.x - FOOD.x, a.y - FOOD.y) < FOOD.r) { a.carry = true; a.str = 1; a.door = null; a.ang += Math.PI; }
        else if (a.carry && Math.hypot(a.x - NEST.x, a.y - NEST.y) < NEST.r) {
          a.carry = false; a.str = 1; a.ang += Math.PI; sim.delivered++;
          if (a.door) {
            sim.trips.push(a.door); if (sim.trips.length > 200) sim.trips.shift();
            if (sim.isBlocked(DOOR_A)) sim.sinceBlock[a.door]++;
          }
          a.door = null;
        }
      }
    };
    sim.reset();
    return sim;
  }
  root.createAntSim = createAntSim;
})(typeof window !== 'undefined' ? window : globalThis);
