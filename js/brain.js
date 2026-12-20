/* brain.js: Chapter 1 (the 3D drawing engine is in holo.js)
   A glowing hologram brain. Drag to spin it, tap a part to learn what it does,
   and slide the age to see how much a brain weighs from newborn to grandparent. */

/* Average brain weight in grams. These are rounded averages of boys and girls, men and women
   (adult men are around 1,400 g and adult women around 1,250 g). Real brains vary a lot. */
const BRAIN_WEIGHT = { ages: [0, 1, 5, 10, 15, 20, 40, 60, 80], vals: [380, 950, 1200, 1270, 1310, 1330, 1330, 1300, 1250] };

const BRAIN_INFO = {
  frontal: {
    name: 'Frontal lobe', emoji: '💡', tag: 'The planner and the doer', rgb: [255, 110, 170],
    does: ['Thinks ahead, plans and makes decisions.',
           'Sends "move!" signals to your muscles (the motor strip at its back).',
           'Helps you speak, and shapes your personality and self-control.'],
    real: 'Deciding to put your phone down and start your homework is your frontal lobe at work.',
    fun: 'It is the last part to finish growing. Its decision-making wiring keeps maturing until about age 25.',
    stat: 'The biggest lobe. All four lobes together (the cerebrum) are about 85% of the brain, roughly 1,100 g.'
  },
  parietal: {
    name: 'Parietal lobe', emoji: '🤚', tag: 'The touch and map part', rgb: [255, 200, 60],
    does: ['Feels touch, pressure, pain and temperature.',
           'Knows where your body is in space, even with your eyes closed.',
           'Helps with maps, directions and number sense.'],
    real: 'Close your eyes and touch your nose. You can do it because of your parietal lobe.',
    fun: 'Your fingers and lips get a huge share of its touch strip, which is why they feel so sensitive.',
    stat: 'Part of the cerebrum (about 85% of the brain). Lobes are not weighed separately.'
  },
  temporal: {
    name: 'Temporal lobe', emoji: '🎧', tag: 'The listener', rgb: [60, 230, 170],
    does: ['Hearing: sounds from your ears arrive here first.',
           'Understands words and language.',
           'Stores memories and recognises faces and voices (with the hippocampus).'],
    real: 'Knowing a friend by their voice before you see them uses your temporal lobe.',
    fun: 'It sits under your temples, the sides of your head. That is where its name comes from.',
    stat: 'Part of the cerebrum (about 85% of the brain). There is one on each side.'
  },
  occipital: {
    name: 'Occipital lobe', emoji: '👁️', tag: 'The picture maker', rgb: [120, 150, 255],
    does: ['Turns signals from your eyes into the pictures you see.',
           'Handles colour, shape and movement.',
           'It is the smallest lobe, right at the back of your head.'],
    real: 'Your eyes only catch light. Your occipital lobe turns it into a picture.',
    fun: 'You "see" with the back of your head: a hard bump there can even make people see stars.',
    stat: 'Part of the cerebrum (about 85% of the brain).'
  },
  cerebellum: {
    name: 'Cerebellum', emoji: '🚲', tag: 'The balance boss (the "little brain")', rgb: [190, 110, 255],
    does: ['Keeps your balance and posture.',
           'Smooths and times every movement.',
           'Stores muscle memory for skills like cycling or typing.'],
    real: 'Riding a bike without thinking about each pedal? That is your cerebellum.',
    fun: 'It is only about 10% of the brain by weight, but it holds more than half of all your neurons.',
    stat: 'Adult: about 150 g (roughly 10% of the brain).'
  },
  brainstem: {
    name: 'Brainstem', emoji: '🫁', tag: 'The autopilot', rgb: [255, 140, 60],
    does: ['Controls breathing, heart rate and blood pressure without you thinking.',
           'Handles swallowing, coughing and staying awake.',
           'Every message between your brain and your body travels through it.'],
    real: 'You never have to remember to breathe while you sleep. Thank your brainstem.',
    fun: 'Its lower part, the medulla, is the control centre that speeds up or slows down your heart. See the Heart chapter!',
    stat: 'Adult: about 30 g (roughly 2% of the brain).'
  },
  hippocampus: {
    name: 'Hippocampus', emoji: '🐴', tag: 'The memory maker (hidden deep inside)', rgb: [120, 255, 255],
    does: ['Turns new experiences into long-term memories.',
           'Helps you learn the layout of places, like a mental map.',
           'You have two: one on each side, tucked inside the temporal lobes.'],
    real: 'Remembering where you left your bike uses your hippocampus.',
    fun: 'Its name means "seahorse" in Greek because of its curved shape. London taxi drivers, who memorise the whole city, have a bigger back part of it.',
    stat: 'Adult: about 3 to 5 g each. Tiny but mighty!'
  }
};

Game.register({
  id: 'brain', emoji: '🧠', title: 'Brain', accent: '#ff8ac8', accentInk: '#2a1f5c',
  tagline: 'Spin a 3D hologram brain and touch every part.',
  question: 'What does each part of your brain do, and how big is it at every age?',
  guess: {
    q: 'Your brain is only about 2% of your body weight. How much of your body\'s energy does it use?',
    options: ['About 2%', 'About 20%', 'About 50%'],
    answer: 1, right: 'Wow, you knew it!', wrong: 'Surprise! It is about 20%.'
  },
  missions: [
    'Brain explorer: touch all 7 parts of the hologram.',
    'Time machine: slide the age down to a newborn, then back up to a teenager (13+).',
    'X-ray vision: switch to X-ray and touch the hidden hippocampus.'
  ],
  why: [
    'Your brain weighs about <b>1.3 kg</b> (3 pounds) but uses about <b>20%</b> of your body\'s energy and oxygen. It is made of roughly <b>86 billion neurons</b> that talk to each other with tiny electrical and chemical signals.',
    'The big wrinkly top part is the <b>cerebrum</b>. It has 4 lobes: <b>frontal</b> (planning and movement), <b>parietal</b> (touch and body position), <b>temporal</b> (hearing and memory) and <b>occipital</b> (seeing). The wrinkles make more surface area, so more brain fits inside your skull.',
    'Underneath are the <b>cerebellum</b> (balance and coordination), the <b>brainstem</b> (the autopilot for breathing and heartbeat) and the <b>hippocampus</b> deep inside (new memories).',
    '📈 A newborn brain weighs about 380 g, around <b>28%</b> of an adult brain. It more than doubles in the first year, and by age 5 it is already about 90% of adult size. The wiring keeps changing though, and the frontal lobe is still maturing in the mid-20s.',
    '❤️ The brainstem is also the boss of your heart rate. See how it talks to the heart in the <a href="#heart">Heart chapter</a>!'
  ],

  build(ui) {
    const info = BRAIN_INFO, W = 800, H = 480;
    const L = makeCanvas(W, H, ui.stage, 'A glowing 3D hologram of a brain. Drag to spin it and tap a part to learn about it.');
    const holo = Holo.create(L, { yaw: -1.35, pitch: 0.18, f: 185, cy: 220, pivot: [0, -0.3, 0], baseY: -1.3, baseR: 1.1, onSelect: p => showPart(p) });

    /* ---------- build the 3D brain out of dots ---------- */
    const A = 0.74, B = 0.62, C = 1.0, buckets = { frontal: [], parietal: [], temporal: [], occipital: [] };
    for (const [dx, dy, dz] of Holo.sphereDirs(1900)) {
      if (dy < -0.55 && Math.abs(dx) < 0.55 && dz < 0.15) continue;           // leave room underneath for the brainstem
      const fissure = 0.05 - 0.35 * dz;                                       // the slanted groove that separates the temporal lobe
      let region;
      if (dz < -0.55) region = 'occipital';
      else if (dy < fissure && Math.abs(dx) > 0.25 && dz > -0.62 && dz < 0.5) region = 'temporal';
      else if (dz >= 0.28) region = 'frontal';
      else region = 'parietal';
      const wrinkle = 1 + 0.04 * Math.sin(10 * dx + 4 * dy) * Math.sin(9 * dz - 3 * dx) + 0.03 * Math.sin(16 * dy + 5 * dz) * Math.cos(12 * dx);
      const x = A * dx * wrinkle, z = C * dz * wrinkle;
      let y = B * (dy < 0 ? dy * 0.8 : dy) * wrinkle;
      if (dy > 0.15) y -= 0.1 * Math.exp(-Math.pow(x / 0.07, 2)) * Math.min(1, (dy - 0.15) * 3);   // the groove between the two halves
      buckets[region].push([x, y, z]);
    }
    const mk = (id, pts, extra) => holo.add(Object.assign({ id, name: info[id].name, rgb: info[id].rgb, pts }, extra));
    mk('frontal', buckets.frontal, { anchor: [0.55, 0.42, 0.85], sym: true });
    mk('parietal', buckets.parietal, { anchor: [0.4, 0.62, -0.2], sym: true });
    mk('temporal', buckets.temporal, { anchor: [0.7, -0.25, 0.1], sym: true });
    mk('occipital', buckets.occipital, { anchor: [0.35, 0.1, -0.95], sym: true });
    mk('cerebellum', Holo.ellipsoid(380, [0, -0.52, -0.62], [0.46, 0.27, 0.34], (dx, dy) => 1 + 0.05 * Math.sin(30 * dy)), { anchor: [0.3, -0.58, -0.88], sym: true });
    mk('brainstem', Holo.tube([[0, -0.2, -0.1], [0, -0.55, -0.22], [0, -0.95, -0.36], [0, -1.22, -0.4]], s => 0.17 - 0.07 * s, { step: 0.05, ring: 10 }), { anchor: [0.12, -1.05, -0.38] });
    const hip = [];
    [1, -1].forEach(sd => Holo.tube([[0.38 * sd, -0.3, 0.2], [0.44 * sd, -0.22, 0.0], [0.42 * sd, -0.05, -0.25], [0.34 * sd, 0.1, -0.48]], 0.055, { step: 0.035, ring: 7 }).forEach(p => hip.push(p)));
    mk('hippocampus', hip, { inner: true, anchor: [0.43, -0.2, -0.05], sym: true, label: 'xray', twinkle: 0.1, size: 9 });
    holo.get('brainstem').twinkle = 0.2;

    /* ---------- controls ---------- */
    let age = 20, babySeen = false;
    const touched = new Set(), c = ui.controls;
    const ageSlider = addSlider(c, { label: 'Age', min: 0, max: 80, step: 1, value: age, fmt: Holo.fmtAge, onInput: v => setAge(v, true) });
    const looks = addSegmented(c, 'Look', [{ label: '✨ Surface', value: false }, { label: '🩻 X-ray', value: true }], false, v => { holo.xray = v; });
    addSegmented(c, 'Names', [{ label: '🏷️ On', value: true }, { label: 'Off', value: false }], true, v => { holo.labels = v; });
    const spin = addSegmented(c, 'Auto-spin', [{ label: '🔄 On', value: true }, { label: 'Off', value: false }], true, v => { holo.auto = v; });
    const views = h('div', { class: 'btn-row' }); c.append(views);
    addButton(views, '👈 Side', () => holo.goTo(-1.35, 0.18), 'ghost');
    addButton(views, '😀 Front', () => holo.goTo(0, 0.1), 'ghost');
    addButton(views, '⬇️ Top', () => holo.goTo(Math.PI, 1.4), 'ghost');
    c.append(h('p', { class: 'hint' }, '👆 Drag the hologram to spin it. Tap (or touch) a glowing part to learn about it.'));

    /* ---------- info card ---------- */
    const infoCard = h('div', { class: 'card info-card' }); ui.under.append(infoCard);
    function showDefault() {
      infoCard.innerHTML = ''; infoCard.style.setProperty('--pc', 'var(--accent)');
      infoCard.append(h('h3', {}, '👆 Touch any glowing part!'),
        h('p', {}, 'Tap a part of the brain to see its name, what it does, a real-life example and a fun fact. There are 7 parts to find. One of them is hidden: try the 🩻 X-ray look.'),
        h('div', { class: 'pills' }, h('span', { class: 'pill' }, '🧠 about 86 billion neurons'), h('span', { class: 'pill' }, '⚡ uses about 20% of your energy'), h('span', { class: 'pill' }, '💧 about 75% water')));
    }
    showDefault();
    function showPart(p) {
      if (!p) return;
      Holo.renderInfo(infoCard, info[p.id], info[p.id].rgb);
      touched.add(p.id);
      if (touched.size >= 7) ui.missions.complete(0);
      if (p.id === 'hippocampus' && holo.xray) ui.missions.complete(2);
      progress.textContent = '🔎 Parts found: ' + touched.size + ' / 7';
    }

    /* ---------- weight card ---------- */
    const wCard = h('div', { class: 'card' }); ui.under.append(wCard);
    wCard.append(h('h3', {}, '⚖️ How much does a brain weigh?'));
    const ageText = h('span', { class: 'num' }), weightText = h('div', { class: 'bigweight' }), subText = h('p', { class: 'hint' }), progress = h('span', { class: 'pill' }, '🔎 Parts found: 0 / 7');
    wCard.append(h('div', { class: 'readout-top' }, ageText, progress), weightText, subText);
    const bars = Holo.ageBars(wCard, BRAIN_WEIGHT, 'g', v => setAge(v, false));
    wCard.append(h('p', { class: 'hint' }, 'Averages in grams. Tap a bar to jump to that age. Real brains vary from person to person, and adult men are a little heavier than women on average.'));

    function setAge(v, fromSlider) {
      age = v; if (!fromSlider) ageSlider.set(v);
      const g = Holo.lerpTable(BRAIN_WEIGHT.ages, BRAIN_WEIGHT.vals, age), adult = Holo.lerpTable(BRAIN_WEIGHT.ages, BRAIN_WEIGHT.vals, 25);
      holo.size = Math.cbrt(g / adult);
      ageText.textContent = Holo.ageName(age) + ' · ' + Holo.fmtAge(age);
      weightText.textContent = Holo.fmtNum(g) + ' g';
      subText.textContent = (g / 1000).toFixed(2) + ' kg · ' + (g / 453.6).toFixed(1) + ' lb · ' + Math.round(g / adult * 100) + '% of an adult brain';
      bars.update(age);
      if (age <= 1) babySeen = true;
      if (babySeen && age >= 13) ui.missions.complete(1);
    }
    setAge(age, true);

    const loop = makeLoop(dt => { holo.update(dt); holo.draw(holo.time); });
    return {
      start() { loop.start(); }, stop() { loop.stop(); },
      debug: { holo, setAge, touched, pickAt: id => { const p = holo.get(id); let best = 0; for (let i = 0; i < p.n; i++) if (p.st[i] > p.st[best]) best = i; return { x: p.sx[best], y: p.sy[best] }; },
               setXray: v => { holo.xray = v; looks.set(v); } }
    };
  }
});
