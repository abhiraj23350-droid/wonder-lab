/* heart.js: Chapter 2 (the 3D drawing engine is in holo.js)
   A glowing hologram heart that beats. Tap parts to learn about them, watch the blood travel
   (blue = low oxygen, red = rich in oxygen), switch on the electric signal, and exercise to see
   how the brain speeds the heart up. */

/* rounded average numbers (they differ between people) */
const HEART_WEIGHT = { ages: [0, 1, 5, 10, 15, 20, 40, 60, 80], vals: [22, 50, 90, 130, 200, 270, 285, 295, 300] };   // grams
const REST_HR = { ages: [0, 1, 3, 5, 10, 15, 20, 80], vals: [130, 115, 100, 95, 85, 75, 70, 70] };                   // beats per minute when relaxed
const BLOOD_L = { ages: [0, 1, 5, 10, 15, 20, 80], vals: [0.3, 0.8, 1.4, 2.3, 3.9, 5.0, 5.0] };                      // litres of blood in the body

const BLUE = [70, 170, 255], RED = [255, 80, 110], YEL = [255, 226, 90], GOLD = [255, 240, 150], PINK = [255, 150, 200];

const HEART_INFO = {
  ra: { name: 'Right atrium', emoji: '🔵', tag: 'Blue blood arrives home', rgb: BLUE,
    does: ['Collects oxygen-poor (blue) blood coming back from your body through the two big veins (vena cava).',
           'Squeezes it down into the right ventricle.',
           'Holds the SA node, the heart\'s natural pacemaker, in its wall.'],
    real: 'Think of it as a waiting room: blood waits here for a moment before moving on.',
    fun: 'Atria have thin walls (about 2 to 3 mm) because they only push blood a very short way.',
    stat: 'Wall thickness: about 2 to 3 mm.' },
  rv: { name: 'Right ventricle', emoji: '🫁', tag: 'The pump to the lungs', rgb: BLUE,
    does: ['Pushes oxygen-poor blood through the pulmonary valve into the lungs.',
           'Needs only gentle pressure, because the lungs are very close by.',
           'Squeezes about 70 mL of blood out with every beat at rest (same as the left side).'],
    real: 'It sends the blood for a refill of oxygen, like going to the petrol station.',
    fun: 'Its wall is only about a third as thick as the left ventricle\'s, because the trip to the lungs is short.',
    stat: 'Wall thickness: about 3 to 5 mm.' },
  la: { name: 'Left atrium', emoji: '🔴', tag: 'Red blood arrives from the lungs', rgb: RED,
    does: ['Collects oxygen-rich (red) blood from the lungs through 4 pulmonary veins.',
           'Pushes it through the mitral valve into the left ventricle.',
           'Sits at the back of the heart.'],
    real: 'Fresh, oxygen-filled blood waits here before the big push.',
    fun: 'It hides at the back of the heart, which is why doctors sometimes scan the heart from inside the food pipe, right behind it.',
    stat: 'Wall thickness: about 2 to 3 mm.' },
  lv: { name: 'Left ventricle', emoji: '💪', tag: 'The heavyweight champion', rgb: RED,
    does: ['Pumps oxygen-rich blood through the aortic valve to your whole body, from your brain to your toes.',
           'Has the thickest, strongest wall in the heart.',
           'Holds about 120 mL when full and pushes out about 70 mL each beat at rest.'],
    real: 'Every time it squeezes you can feel the push as your pulse, at your wrist or neck.',
    fun: 'It has to push blood around about 100,000 km of blood vessels in an adult body.',
    stat: 'Wall thickness: about 8 to 12 mm, roughly 3 times thicker than the right ventricle.' },
  tv: { name: 'Tricuspid valve', emoji: '🚪', tag: 'One-way door: right atrium → right ventricle', rgb: YEL,
    does: ['Has 3 flaps that open to let blood into the right ventricle.',
           'Snaps shut when the ventricle squeezes, so blood cannot leak backwards.',
           'Its closing is part of the "lub" sound of a heartbeat.'],
    real: 'It works like a door that only opens one way.',
    fun: '"Tri" means three: it has 3 flaps (cusps).', stat: null },
  pv: { name: 'Pulmonary valve', emoji: '🚪', tag: 'One-way door: right ventricle → lungs', rgb: YEL,
    does: ['Has 3 cup-shaped flaps.',
           'Opens when the right ventricle squeezes, so blood flows to the lungs.',
           'Closes right after, which makes part of the "dub" sound.'],
    real: 'It stops blood from sliding back into the heart after each beat.',
    fun: 'Together with the aortic valve it makes the "dub" of "lub-dub".', stat: null },
  mv: { name: 'Mitral valve', emoji: '🚪', tag: 'One-way door: left atrium → left ventricle', rgb: YEL,
    does: ['Has only 2 flaps, the only heart valve like that.',
           'Lets red blood drop into the left ventricle, then snaps shut.',
           'Its closing is part of the "lub" sound.'],
    real: 'Handles the highest pressure of any valve in the heart.',
    fun: 'Its name comes from the "mitre", a bishop\'s pointed hat, which it looks like.', stat: null },
  av: { name: 'Aortic valve', emoji: '🚪', tag: 'One-way door: left ventricle → aorta', rgb: YEL,
    does: ['Has 3 flaps and opens with each squeeze of the left ventricle.',
           'Sends oxygen-rich blood into the aorta, then closes tightly.',
           'Its closing is part of the "dub" sound.'],
    real: 'It opens and closes about 100,000 times every day.',
    fun: 'Between beats it keeps the blood in the aorta from flowing back into the heart.', stat: null },
  aorta: { name: 'Aorta', emoji: '🛣️', tag: 'The body\'s main highway', rgb: RED,
    does: ['Carries oxygen-rich blood up from the left ventricle, over an arch, then down the body.',
           'Branches feed your brain (through the neck arteries), arms, belly and legs.',
           'Its stretchy walls absorb each push and smooth the flow.'],
    real: 'It is the biggest artery, about as wide as a ₹10 coin in an adult.',
    fun: 'Your brain is only about 2% of your weight but gets about 15% of the blood the heart pumps.',
    stat: 'Diameter in an adult: about 2.5 cm.' },
  pa: { name: 'Pulmonary artery', emoji: '🔵', tag: 'The road to the lungs', rgb: BLUE,
    does: ['Carries oxygen-poor blood from the right ventricle to the lungs.',
           'Splits into two branches, one for each lung.',
           'It is the only artery in your body that carries oxygen-poor blood.'],
    real: 'Rule to remember: arteries take blood AWAY from the heart, veins bring it BACK. The colour does not matter.',
    fun: 'Blood inside it is dark red, not really blue. Diagrams use blue to show "low oxygen".', stat: null },
  vc: { name: 'Vena cava', emoji: '🛬', tag: 'The two big return veins', rgb: BLUE,
    does: ['The superior vena cava brings blood back from your head and arms.',
           'The inferior vena cava brings it back from your belly and legs.',
           'Both empty into the right atrium.'],
    real: 'They are the two biggest veins in your body.',
    fun: 'Veins have tiny one-way valves, and your leg muscles squeeze them to push blood uphill.', stat: null },
  pvn: { name: 'Pulmonary veins', emoji: '🔴', tag: 'Red blood back from the lungs', rgb: RED,
    does: ['4 veins bring oxygen-rich blood from the lungs into the left atrium.',
           'They are the only veins in your body that carry oxygen-rich blood.'],
    real: 'Their blood just picked up fresh oxygen in the lungs.',
    fun: 'Two come from each lung.', stat: null },
  lungs: { name: 'Lungs', emoji: '🌬️', tag: 'The oxygen refill station', rgb: PINK,
    does: ['Blood drops off carbon dioxide and picks up fresh oxygen here, so it turns bright red.',
           'This happens in hundreds of millions of tiny air sacs called alveoli.',
           'Blood passes through them in about one second.'],
    real: 'Every breath you take refills the oxygen that the blood delivers to your cells.',
    fun: 'The lungs here are shown faintly. Notice how they breathe slowly in and out.', stat: null },
  sa: { name: 'SA node', emoji: '⚡', tag: 'The natural pacemaker', rgb: GOLD,
    does: ['A tiny patch of special cells in the right atrium wall.',
           'Fires an electric signal all by itself, about 60 to 100 times a minute when an adult rests.',
           'Nerves from the brain can speed it up or slow it down.'],
    real: 'It is the drummer of the heart. Everyone else follows its beat.',
    fun: 'A transplanted heart still beats, because the SA node starts each beat by itself.', stat: null },
  an: { name: 'AV node', emoji: '🚦', tag: 'The gatekeeper', rgb: GOLD,
    does: ['Receives the signal after the atria squeeze.',
           'Holds it back for about 0.1 second, so the ventricles can fill first.',
           'Then passes it down to the ventricles.'],
    real: 'It is a traffic light that stops the ventricles from squeezing too early.',
    fun: 'Without this tiny pause, the atria and ventricles would squeeze together and the pump would work much worse.', stat: null },
  pk: { name: 'His-Purkinje fibres', emoji: '🕸️', tag: 'The fast wiring', rgb: GOLD,
    does: ['Carry the signal down the middle wall to the bottom tip of the heart.',
           'Spread through the ventricle walls in a fraction of a second.',
           'So the ventricles squeeze from the bottom up, pushing blood out through the top.'],
    real: 'Like a fibre-optic network that reaches every part of the muscle at almost the same time.',
    fun: 'Signals run along them several times faster than through ordinary heart muscle.', stat: null }
};

Game.register({
  id: 'heart', emoji: '❤️', title: 'Heart', accent: '#ff6b6b', accentInk: '#2a1f5c',
  tagline: 'A beating hologram heart. Follow the blood!',
  question: 'How does your heart pump blood around the body, and who tells it how fast to go?',
  guess: {
    q: 'Your heart is a muscle about the size of your fist. About how many times does it beat in one day?',
    options: ['About 1,000 times', 'About 100,000 times', 'About 10 million times'],
    answer: 1, right: 'Yes! About 70 beats a minute adds up to roughly 100,000 a day.', wrong: 'Actually about 100,000. 70 beats a minute × 60 × 24 is roughly 100,000!'
  },
  missions: [
    'Meet the chambers: touch all 4 chambers (2 atria and 2 ventricles).',
    'Sprint! Push the effort slider until the heart goes above 150 beats per minute.',
    'Find the pacemaker: switch to ⚡ Electric and touch the SA node.'
  ],
  why: [
    'Your heart is really <b>two pumps side by side</b>. The right side sends oxygen-poor (<span style="color:#2d9cff"><b>blue</b></span>) blood to the lungs. The left side sends oxygen-rich (<span style="color:#ff3b5c"><b>red</b></span>) blood to the whole body. Each side has a small collecting room, the <b>atrium</b>, and a big pumping room, the <b>ventricle</b>.',
    'Four <b>valves</b> are one-way doors, so blood never flows backwards. The "lub-dub" sound of a heartbeat is those valves snapping shut: "lub" is the two valves between atria and ventricles, "dub" is the two valves at the exits.',
    '⚡ What keeps the beat? A tiny natural pacemaker, the <b>SA node</b>, fires an electric signal. It pauses for about 0.1 s at the <b>AV node</b> so the ventricles can fill, then races down the <b>Purkinje fibres</b> so the ventricles squeeze from the bottom up.',
    '🧠 <b>Who controls the speed?</b> Sensors in the aorta and neck arteries notice blood pressure, oxygen and carbon dioxide. They message the <b>brainstem</b>. When you run, it sends signals along the sympathetic nerves (plus adrenaline) to the SA node: faster and stronger beats. When you rest, the vagus nerve slows the heart down again. Blood vessels also widen in your muscles and narrow in places that can wait, like the gut.',
    '📈 A newborn heart weighs only about 22 g. It grows with you to about 250 to 300 g as an adult. A baby\'s heart beats much faster (about 130 times a minute) because it is small and the body needs lots of oxygen. Try the age slider!'
  ],

  build(ui) {
    const info = HEART_INFO, W = 800, H = 480;
    const L = makeCanvas(W, H, ui.stage, 'A glowing 3D hologram of a beating heart with blood flowing through it. Drag to spin it and tap a part to learn about it.');
    const holo = Holo.create(L, { yaw: 0.25, pitch: 0.12, f: 150, cy: 216, pivot: [0, 0.25, 0], baseY: -1.0, baseR: 1.0, onSelect: p => showPart(p) });

    /* ---------- build the heart out of dots ---------- */
    const wob = (dx, dy, dz) => 1 + 0.03 * Math.sin(14 * dy + 3 * dx);          // tiny muscle ripples
    const mk = (id, pts, extra) => holo.add(Object.assign({ id, name: info[id].name, rgb: info[id].rgb, pts }, extra));
    mk('ra', Holo.ellipsoid(420, [-0.5, 0.18, -0.05], [0.3, 0.38, 0.3], wob), { center: [-0.5, 0.18, -0.05], anchor: [-0.7, 0.2, 0.1] });
    mk('rv', Holo.ellipsoid(520, [-0.1, -0.3, 0.26], [0.42, 0.52, 0.34], wob), { center: [-0.1, -0.3, 0.26], anchor: [-0.35, -0.55, 0.5] });
    mk('la', Holo.ellipsoid(380, [0.28, 0.42, -0.36], [0.36, 0.28, 0.28], wob), { center: [0.28, 0.42, -0.36], anchor: [0.45, 0.6, -0.5] });
    mk('lv', Holo.ellipsoid(640, [0.32, -0.28, -0.02], [0.42, 0.68, 0.4], wob), { center: [0.32, -0.28, -0.02], anchor: [0.62, -0.45, 0.25] });
    const aortaPts = Holo.tube([[0.2, 0.26, 0], [0.12, 0.72, 0.02], [0.24, 1.0, -0.1], [0.48, 0.94, -0.26], [0.6, 0.62, -0.38], [0.62, 0.1, -0.44], [0.55, -0.55, -0.42]], s => 0.12 - 0.04 * s, { step: 0.05, ring: 10 })
      .concat(Holo.tube([[0.24, 1.0, -0.1], [0.2, 1.25, -0.09], [0.1, 1.45, -0.07]], 0.05, { step: 0.05, ring: 7 }));
    mk('aorta', aortaPts, { anchor: [0.25, 1.0, -0.1] });
    mk('pa', Holo.tube([[-0.05, 0.16, 0.34], [-0.03, 0.52, 0.27]], 0.085, { step: 0.05, ring: 9 })
      .concat(Holo.tube([[-0.03, 0.52, 0.27], [-0.38, 0.75, 0.1], [-0.72, 0.62, -0.1]], 0.065, { step: 0.05, ring: 8 }))
      .concat(Holo.tube([[-0.03, 0.52, 0.27], [0.36, 0.82, 0.08], [0.74, 0.66, -0.12]], 0.065, { step: 0.05, ring: 8 })), { anchor: [-0.25, 0.8, 0.2] });
    mk('vc', Holo.tube([[-0.54, 0.45, -0.05], [-0.55, 0.8, -0.05], [-0.54, 1.12, -0.05]], 0.085, { step: 0.05, ring: 9 })
      .concat(Holo.tube([[-0.5, -0.05, -0.1], [-0.5, -0.45, -0.12], [-0.45, -0.8, -0.14]], 0.09, { step: 0.05, ring: 9 })), { anchor: [-0.6, 1.05, -0.05] });
    mk('pvn', Holo.tube([[0.8, 0.3, -0.32], [0.58, 0.44, -0.38]], 0.055, { step: 0.04, ring: 7 })
      .concat(Holo.tube([[0.8, 0.18, -0.4], [0.56, 0.38, -0.42]], 0.055, { step: 0.04, ring: 7 }))
      .concat(Holo.tube([[-0.8, 0.22, -0.42], [-0.4, 0.4, -0.56], [0, 0.44, -0.46]], 0.055, { step: 0.04, ring: 7 }))
      .concat(Holo.tube([[-0.8, 0.32, -0.34], [-0.4, 0.5, -0.5], [0.02, 0.5, -0.42]], 0.055, { step: 0.04, ring: 7 })), { anchor: [0.72, 0.3, -0.38], label: 'selected', size: 7 });
    mk('lungs', Holo.ellipsoid(300, [0.98, 0.3, -0.25], [0.3, 0.62, 0.32]).concat(Holo.ellipsoid(300, [-0.98, 0.3, -0.25], [0.3, 0.62, 0.32])), { anchor: [-1.15, 0.35, -0.25], sym: true, alpha: 0.5, size: 7, twinkle: 0.35 });
    mk('tv', Holo.valve([-0.32, -0.02, 0.12], [0.4, -0.5, 0.3], 0.13, 3), { anchor: [-0.32, -0.02, 0.12], label: 'selected', size: 9 });
    mk('pv', Holo.valve([-0.05, 0.17, 0.34], [0.05, 1, -0.1], 0.09, 3), { anchor: [-0.05, 0.17, 0.34], label: 'selected', size: 9 });
    mk('mv', Holo.valve([0.3, 0.14, -0.22], [0, -1, 0.25], 0.14, 2), { anchor: [0.3, 0.14, -0.22], label: 'selected', size: 9 });
    mk('av', Holo.valve([0.2, 0.26, 0], [-0.2, 1, 0], 0.1, 3), { anchor: [0.2, 0.26, 0], label: 'selected', size: 9 });
    mk('sa', Holo.blob([-0.55, 0.42, -0.12], 0.07, 40, 5), { inner: true, anchor: [-0.55, 0.42, -0.12], label: 'xray', size: 12, twinkle: 0 });
    mk('an', Holo.blob([-0.18, 0.06, -0.02], 0.06, 36, 6), { inner: true, anchor: [-0.18, 0.06, -0.02], label: 'xray', size: 12, twinkle: 0 });
    const wires = Holo.line([[-0.18, 0.06, -0.02], [-0.08, -0.15, 0.03], [0.12, -0.55, 0.08], [0.25, -0.88, 0.05]], 0.03)
      .concat(Holo.line([[0.12, -0.55, 0.08], [-0.15, -0.6, 0.28], [-0.3, -0.55, 0.45]], 0.03))
      .concat(Holo.line([[0.12, -0.55, 0.08], [0.45, -0.5, 0.2], [0.6, -0.25, 0.15]], 0.03))
      .concat(Holo.line([[0.12, -0.55, 0.08], [0.5, -0.65, -0.2], [0.62, -0.4, -0.3]], 0.03));
    mk('pk', wires, { inner: true, anchor: [0.12, -0.55, 0.08], label: 'xray', size: 8, twinkle: 0 });

    /* ---------- the road the blood travels on (a loop) ---------- */
    function makeCurve(pts, k) {
      const dense = Holo.catmull(pts, k), cum = [0];
      for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1], dense[i][2] - dense[i - 1][2]));
      const total = cum[cum.length - 1];
      return { dense, cum, total, k, at(u, out) {
        const d = Math.max(0, Math.min(total, u * total)); let lo = 0, hi = cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
        const f = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = dense[lo], b = dense[hi];
        out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f; return out;
      } };
    }
    const HEAD = [[-0.5, 0.22, -0.05], [-0.32, -0.02, 0.12], [-0.15, -0.35, 0.28], [-0.05, 0.18, 0.34], [-0.03, 0.52, 0.27]];
    const LUNG = {
      R: [[-0.38, 0.75, 0.1], [-0.72, 0.62, -0.1], [-0.98, 0.38, -0.25], [-0.8, 0.2, -0.42], [-0.4, 0.4, -0.56], [-0.05, 0.44, -0.46]],
      L: [[0.36, 0.82, 0.08], [0.74, 0.66, -0.12], [0.98, 0.38, -0.25], [0.82, 0.22, -0.38], [0.58, 0.42, -0.4]]
    };
    const TAIL = [[0.28, 0.42, -0.36], [0.3, 0.12, -0.2], [0.36, -0.3, -0.04], [0.2, 0.26, 0], [0.12, 0.72, 0.02], [0.24, 1.0, -0.1]];
    const BODY = {
      low: [[0.48, 0.94, -0.26], [0.6, 0.62, -0.38], [0.62, 0.1, -0.44], [0.55, -0.55, -0.42], [0.15, -0.95, -0.3], [-0.45, -0.9, -0.15], [-0.5, -0.45, -0.12]],
      up: [[0.2, 1.25, -0.09], [0.1, 1.45, -0.07], [-0.3, 1.35, -0.05], [-0.55, 1.12, -0.05], [-0.54, 0.62, -0.05]]
    };
    const bodyMark = { low: 3, up: 1 };
    const roads = [];
    ['R', 'L'].forEach(ls => ['low', 'up'].forEach(bs => {
      const wp = HEAD.concat(LUNG[ls], TAIL, BODY[bs], [HEAD[0]]);
      const cv = makeCurve(wp, 10);
      const lungIdx = HEAD.length + 2, bodyIdx = HEAD.length + LUNG[ls].length + TAIL.length + bodyMark[bs];
      cv.lungU = cv.cum[lungIdx * 10] / cv.total; cv.bodyU = cv.cum[bodyIdx * 10] / cv.total;
      roads.push({ cv, weight: bs === 'low' ? 0.7 : 0.3 });
    }));
    const cells = [];
    for (let i = 0; i < 170; i++) {
      const r = Math.random() * 2 | 0, low = Math.random() < 0.7;
      cells.push({ road: roads[r * 2 + (low ? 0 : 1)].cv, u: Math.random(), v: 0.8 + Math.random() * 0.4 });
    }
    const redness = (u, cv) => Math.max(0, Math.min(1, (u - cv.lungU) / 0.05)) - Math.max(0, Math.min(1, (u - cv.bodyU) / 0.04));
    const conduct = makeCurve([[-0.55, 0.42, -0.12], [-0.4, 0.25, -0.08], [-0.18, 0.06, -0.02], [-0.08, -0.15, 0.03], [0.12, -0.55, 0.08], [0.25, -0.88, 0.05]], 8);
    const branches = [
      makeCurve([[0.12, -0.55, 0.08], [-0.15, -0.6, 0.28], [-0.3, -0.55, 0.45]], 8),
      makeCurve([[0.12, -0.55, 0.08], [0.45, -0.5, 0.2], [0.6, -0.25, 0.15]], 8),
      makeCurve([[0.12, -0.55, 0.08], [0.5, -0.65, -0.2], [0.62, -0.4, -0.3]], 8)
    ];

    /* ---------- state ---------- */
    let age = 20, effort = 12, bpm = 70, mode = 'blood', phase = 0, tAll = 0, lastPhi = 0, soundOn = false, audio = null;
    const touched = new Set();
    const restHr = a => Holo.lerpTable(REST_HR.ages, REST_HR.vals, a);
    function calcBpm() {
      const rest = restHr(age), maxHr = Math.min(210, 220 - age), sleep = rest * 0.8;
      return effort <= 15 ? sleep + (rest - sleep) * effort / 15 : rest + (maxHr - rest) * (effort - 15) / 85;
    }
    const activity = e => e < 6 ? '😴 Sleeping' : e < 25 ? '🛋️ Resting' : e < 45 ? '🚶 Walking' : e < 75 ? '🏃 Jogging' : '💨 Sprinting';

    /* ---------- controls ---------- */
    const c = ui.controls;
    const ageSlider = addSlider(c, { label: 'Age', min: 0, max: 80, step: 1, value: age, fmt: Holo.fmtAge, onInput: v => setAge(v, true) });
    const effSlider = addSlider(c, { label: 'Effort (rest → sprint)', min: 0, max: 100, step: 1, value: effort, fmt: activity, onInput: v => { effort = v; } });
    addSegmented(c, 'Show', [{ label: '🩸 Blood', value: 'blood' }, { label: '⚡ Electric', value: 'electric' }, { label: '🔍 Plain', value: 'plain' }], mode, v => { mode = v; holo.xray = v === 'electric'; });
    addSegmented(c, 'Names', [{ label: '🏷️ On', value: true }, { label: 'Off', value: false }], true, v => { holo.labels = v; });
    addSegmented(c, 'Heartbeat sound', [{ label: '🔇 Off', value: false }, { label: '🔊 On', value: true }], false, v => {
      soundOn = v;
      if (v && !audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; soundOn = false; } }
      if (audio && audio.state === 'suspended') audio.resume();
    });
    addSegmented(c, 'Auto-spin', [{ label: '🔄 On', value: true }, { label: 'Off', value: false }], true, v => { holo.auto = v; });
    const views = h('div', { class: 'btn-row' }); c.append(views);
    addButton(views, '😀 Front', () => holo.goTo(0.25, 0.12), 'ghost');
    addButton(views, '🔙 Back', () => holo.goTo(Math.PI, 0.12), 'ghost');
    addButton(views, '👈 Side', () => holo.goTo(-1.45, 0.1), 'ghost');
    c.append(h('p', { class: 'hint' }, '👆 Drag to spin. Tap a part to learn about it. Blue blood has little oxygen, red blood is full of it. Watch it turn red in the lungs!'));

    function thump(freq, dur, vol) {
      if (!soundOn || !audio) return;
      const now = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq, now); o.frequency.exponentialRampToValueAtTime(freq * 0.55, now + dur);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(audio.destination); o.start(now); o.stop(now + dur);
    }

    /* ---------- info card + readouts ---------- */
    const infoCard = h('div', { class: 'card info-card' }); ui.under.append(infoCard);
    function showDefault() {
      infoCard.innerHTML = ''; infoCard.style.setProperty('--pc', 'var(--accent)');
      infoCard.append(h('h3', {}, '👆 Touch any glowing part!'),
        h('p', {}, 'Tap a chamber, valve or vessel to see its name, its job, and a fun fact. Try the ⚡ Electric view to find the heart\'s own pacemaker.'),
        h('div', { class: 'pills' }, h('span', { class: 'pill' }, '👊 about the size of your fist'), h('span', { class: 'pill' }, '🥁 about 100,000 beats a day'), h('span', { class: 'pill' }, '🩸 pumps about 5 L a minute at rest')));
    }
    showDefault();
    function showPart(p) {
      if (!p) return;
      Holo.renderInfo(infoCard, info[p.id], info[p.id].rgb); touched.add(p.id);
      if (['ra', 'rv', 'la', 'lv'].every(k => touched.has(k))) ui.missions.complete(0);
      if (p.id === 'sa' && mode === 'electric') ui.missions.complete(2);
    }

    const stats = h('div', { class: 'card' }); ui.under.append(stats);
    const pills = {
      bpm: h('span', { class: 'pill' }), act: h('span', { class: 'pill' }), out: h('span', { class: 'pill' }), blood: h('span', { class: 'pill' }), day: h('span', { class: 'pill' })
    };
    stats.append(h('h3', {}, '📟 Live heart monitor'), h('div', { class: 'pills' }, pills.bpm, pills.act, pills.out, pills.blood, pills.day));
    const ecg = makeCanvas(800, 120, stats, 'A heart rhythm (ECG) trace that moves along with the beating heart');
    stats.append(h('p', { class: 'hint' }, 'This wavy line is an ECG. It draws the heart\'s electric signal: the little bump is the atria, the tall spike is the ventricles, and the wide bump is them resetting.'));

    const wCard = h('div', { class: 'card' }); ui.under.append(wCard);
    wCard.append(h('h3', {}, '⚖️ How much does a heart weigh?'));
    const ageText = h('span', { class: 'num' }), weightText = h('div', { class: 'bigweight' }), subText = h('p', { class: 'hint' });
    wCard.append(h('div', { class: 'readout-top' }, ageText, h('span', {}, '')), weightText, subText);
    const bars = Holo.ageBars(wCard, HEART_WEIGHT, 'g', v => setAge(v, false));
    wCard.append(h('p', { class: 'hint' }, 'Averages in grams. Tap a bar to jump to that age. Adult men are about 300 g and women about 250 g.'));

    const loopCard = h('div', { class: 'card' }); ui.under.append(loopCard);
    loopCard.append(h('h3', {}, '🧠 Who controls the heart speed?'));
    const stepTexts = ['💪 Your muscles use more oxygen (you run!)', '📡 Sensors in the aorta and neck arteries notice pressure, oxygen and CO₂', '🧠 The brainstem decides: speed up!', '⚡ Nerves tell the SA node: faster and stronger beats'];
    const stepEls = stepTexts.map((t, i) => h('div', { class: 'loop-step' }, h('span', { class: 'loop-n' }, String(i + 1)), h('span', {}, t)));
    const loopStatus = h('p', { class: 'guess-result' });
    loopCard.append(h('div', { class: 'loop' }, stepEls), loopStatus, h('p', { class: 'hint' }, 'Slide the effort up and watch the steps light up. At rest, the vagus nerve keeps the heart calm and slow.'));

    function setAge(v, fromSlider) {
      age = v; if (!fromSlider) ageSlider.set(v);
      const g = Holo.lerpTable(HEART_WEIGHT.ages, HEART_WEIGHT.vals, age), adult = Holo.lerpTable(HEART_WEIGHT.ages, HEART_WEIGHT.vals, 25);
      holo.size = Math.cbrt(g / adult);
      ageText.textContent = Holo.ageName(age) + ' · ' + Holo.fmtAge(age);
      weightText.textContent = Holo.fmtNum(g) + ' g';
      subText.textContent = (g / 453.6 * 16).toFixed(1) + ' oz · ' + Math.round(g / adult * 100) + '% of an adult heart';
      bars.update(age);
    }
    setAge(age, true);

    /* ---------- the beat ---------- */
    const bell = (x, a, b) => (x < a || x > b) ? 0 : Math.sin((x - a) / (b - a) * Math.PI);
    const gauss = (x, mu, s, a) => a * Math.exp(-Math.pow((x - mu) / s, 2));
    const ecgWave = f => gauss(f, 0.07, 0.025, 0.15) - gauss(f, 0.125, 0.008, 0.12) + gauss(f, 0.145, 0.01, 1) - gauss(f, 0.165, 0.01, 0.22) + gauss(f, 0.34, 0.045, 0.28);
    const trace = [];   // [time, value]
    const z = [0, 0, 0], q = { x: 0, y: 0, k: 1, z: 0, t: 0 };
    const bluS = Holo.sprite(BLUE), redS = Holo.sprite(RED), goldS = Holo.sprite([255, 245, 160]);
    const get = id => holo.get(id);
    const [ra, la, rv, lv, tv, mv, pv, av, sa, an, pk, lungs] = ['ra', 'la', 'rv', 'lv', 'tv', 'mv', 'pv', 'av', 'sa', 'an', 'pk', 'lungs'].map(get);

    holo.onAfter = function (ctx, hl, t) {
      const phi = phase % 1, vent = bell(phi, 0.13, 0.45);
      if (mode === 'blood') {
        for (const cell of cells) {
          cell.road.at(cell.u, z); hl.proj(z[0], z[1], z[2], q);
          const r = redness(cell.u, cell.road), s = 13 * q.k * (0.7 + 0.5 * q.t), a = 0.85 * (0.45 + 0.55 * q.t);
          if (r < 0.98) { ctx.globalAlpha = a * (1 - r); ctx.drawImage(bluS, q.x - s / 2, q.y - s / 2, s, s); }
          if (r > 0.02) { ctx.globalAlpha = a * r; ctx.drawImage(redS, q.x - s / 2, q.y - s / 2, s, s); }
        }
        // a little signpost where the blood goes up to the brain
        hl.proj(0.1, 1.45, -0.07, q);
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.font = '600 14px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd6e0'; ctx.fillText('to the brain 🧠', q.x + 8, q.y - 12); ctx.restore();
      } else if (mode === 'electric') {
        ctx.globalAlpha = 0.35;
        for (let i = 0; i < conduct.dense.length; i += 2) { const d = conduct.dense[i]; hl.proj(d[0], d[1], d[2], q); ctx.drawImage(goldS, q.x - 5, q.y - 5, 10, 10); }
        const m = Math.min(1, phi / 0.24);
        conduct.at(m, z); hl.proj(z[0], z[1], z[2], q); const s = 30 * q.k; ctx.globalAlpha = phi < 0.5 ? 1 : 0.2; ctx.drawImage(goldS, q.x - s / 2, q.y - s / 2, s, s);
        if (phi > 0.2 && phi < 0.45) branches.forEach(b => { b.at((phi - 0.2) / 0.22, z); hl.proj(z[0], z[1], z[2], q); const s2 = 24 * q.k; ctx.globalAlpha = 1; ctx.drawImage(goldS, q.x - s2 / 2, q.y - s2 / 2, s2, s2); });
      }
    };

    function drawEcg() {
      const g = ecg.ctx, w = 800, hh = 120;
      g.fillStyle = '#fff5f7'; g.fillRect(0, 0, w, hh);
      g.strokeStyle = '#ffd3de'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, hh); g.stroke(); }
      for (let y = 0; y < hh; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = '#2a1f5c'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, hh - 3);
      const span = 3.2; g.beginPath(); let first = true;
      for (const [tt, v] of trace) {
        const x = (tt - (tAll - span)) / span * w, y = hh - 22 - v * 78;
        if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y);
      }
      g.strokeStyle = '#ff2d55'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke();
      if (trace.length) { const [tt, v] = trace[trace.length - 1]; g.fillStyle = '#ff2d55'; g.beginPath(); g.arc((tt - (tAll - span)) / span * w, hh - 22 - v * 78, 5, 0, 7); g.fill(); }
    }

    let readTimer = 0, loopTimer = 0, sprintFor = 0;
    function frame(dt) {
      holo.update(dt); tAll += dt;
      bpm = calcBpm(); phase += dt * bpm / 60; const phi = phase % 1;
      // heartbeat sounds
      if (lastPhi < 0.13 && phi >= 0.13 || (phi < lastPhi && phi >= 0.13)) thump(70, 0.16, 0.9);
      if (lastPhi < 0.45 && phi >= 0.45 || (phi < lastPhi && phi >= 0.45)) thump(52, 0.14, 0.6);
      lastPhi = phi;
      // the chambers squeeze: atria first, then ventricles
      const at = bell(phi, 0, 0.13), vt = bell(phi, 0.13, 0.45);
      ra.scale = la.scale = 1 - 0.1 * at; rv.scale = lv.scale = 1 - 0.13 * vt;
      const lub = Math.exp(-Math.pow((phi - 0.13) / 0.03, 2)), dub = Math.exp(-Math.pow((phi - 0.45) / 0.03, 2));
      tv.boost = mv.boost = 1 + 2 * lub; pv.boost = av.boost = 1 + 2 * dub;
      sa.boost = 1 + 3 * Math.max(0, 1 - phi / 0.1); an.boost = 1 + 3 * bell(phi, 0.08, 0.2); pk.boost = 1 + 2.5 * bell(phi, 0.14, 0.4);
      lungs.scale = 1 + 0.05 * Math.sin(tAll * (1.2 + effort / 40));
      // the blood moves (faster at higher heart rate, surging when the ventricles squeeze)
      const speed = 1.3 * (bpm / 70) * (0.55 + 0.9 * vt);
      for (const cell of cells) { cell.u += dt * speed * cell.v / cell.road.total; if (cell.u >= 1) cell.u -= 1; }
      // ECG trace
      trace.push([tAll, ecgWave(phi)]); while (trace.length && trace[0][0] < tAll - 3.3) trace.shift();

      readTimer += dt;
      if (readTimer > 0.15) {
        readTimer = 0;
        const g = Holo.lerpTable(HEART_WEIGHT.ages, HEART_WEIGHT.vals, age), sv = 70 * (g / 285) * (1 + 0.4 * effort / 100);
        const out = bpm * sv / 1000;
        pills.bpm.textContent = '💓 ' + Math.round(bpm) + ' beats per minute';
        pills.act.textContent = activity(effort);
        pills.out.textContent = '🩸 pumps about ' + (out < 10 ? out.toFixed(1) : Math.round(out)) + ' L a minute';
        pills.blood.textContent = '🧪 blood in the body: about ' + Holo.lerpTable(BLOOD_L.ages, BLOOD_L.vals, age).toFixed(1) + ' L';
        pills.day.textContent = '🥁 about ' + Holo.fmtNum(Math.round(bpm * 1440 / 100) * 100) + ' beats a day at this rate';
        pills.bpm.className = 'pill ' + (bpm >= 150 ? 'bad' : bpm >= 100 ? 'warn' : 'ok');
        drawEcg();
      }
      if (bpm >= 150) { sprintFor += dt; if (sprintFor > 1.5) ui.missions.complete(1); } else sprintFor = 0;
      loopTimer += dt;
      const active = effort >= 20;
      stepEls.forEach((el, i) => el.classList.toggle('on', active && Math.floor(loopTimer * 1.6) % 4 === i));
      loopStatus.textContent = active ? '🏃 Exercising: sympathetic nerves and adrenaline speed the heart up and make each beat stronger.' : '😌 Resting: the vagus nerve gently slows the heart down.';
      holo.draw(holo.time);
    }
    const loop = makeLoop(frame);
    return {
      start() { loop.start(); }, stop() { loop.stop(); },
      debug: { holo, touched, setAge, setEffort(v) { effort = v; effSlider.set(v); }, setMode(v) { mode = v; holo.xray = v === 'electric'; },
               pickAt: id => { const p = holo.get(id); let best = 0; for (let i = 0; i < p.n; i++) if (p.st[i] > p.st[best]) best = i; return { x: p.sx[best], y: p.sy[best] }; },
               get: () => ({ bpm, mode, age, effort, cells: cells.length }) }
    };
  }
});
