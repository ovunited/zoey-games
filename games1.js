/* Zoey's Games — animals, bubbles, paint, peekaboo, keys, xylophone. */
'use strict';

/* ═══════════════════ 1. Animal friends (3 worlds, tap them all to move on) ═══════════════════ */
const ANIMAL_SETS = [
  { scene: 'meadow', list: [['🐮', 'cow', 'Cow'], ['🐷', 'pig', 'Pig'], ['🐑', 'sheep', 'Sheep'], ['🦆', 'duck', 'Duck'], ['🐴', 'horse', 'Horse'], ['🐓', 'rooster', 'Rooster'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty']] },
  { scene: 'jungle', list: [['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🐯', 'tiger', 'Tiger'], ['🐻', 'bear', 'Bear'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'], ['🦓', 'zebra', 'Zebra']] },
  { scene: 'garden', list: [['🐰', 'bunny', 'Bunny'], ['🐭', 'mouse', 'Mouse'], ['🐦', 'bird', 'Birdie'], ['🐥', 'chick', 'Chick'], ['🦜', 'parrot', 'Parrot'], ['🐝', 'bee', 'Bee'], ['🦃', 'turkey', 'Turkey'], ['🐐', 'goat', 'Goat']] },
];

/* ═══════════════════ 2. Bubble pop — count to ten, then faster ═══════════════════ */
const BUBBLE_SKINS = [null, ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐥', '🐵'], ['🍓', '🍎', '🍌', '🍊', '🍇', '🍉', '🍒'], ['⭐', '🌟', '💖', '🌈', '🦋', '🌸']];

/* ═══════════════════ 3. Paint studio: colours, stamps, colouring pages ═══════════════════ */
const PAGES = [null, 'heart', 'star', 'sun', 'fish', 'house', 'flower'];
function drawPage(c, kind, w, h) {
  c.clearRect(0, 0, w, h);
  if (!kind) return;
  const s = Math.min(w, h) * 0.34, cx = w / 2, cy = h * 0.47;
  c.save(); c.translate(cx, cy); c.lineWidth = 12; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = 'rgba(59,47,74,0.85)';
  c.beginPath();
  if (kind === 'heart') { c.moveTo(0, s * 0.9); c.bezierCurveTo(-s * 1.4, 0, -s * 0.8, -s * 1.1, 0, -s * 0.45); c.bezierCurveTo(s * 0.8, -s * 1.1, s * 1.4, 0, 0, s * 0.9); }
  if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  if (kind === 'sun') { c.arc(0, 0, s * 0.55, 0, 6.283); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.moveTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72); c.lineTo(Math.cos(a) * s, Math.sin(a) * s); } c.moveTo(-s * 0.2, -s * 0.1); c.arc(-s * 0.2, -s * 0.1, 3, 0, 6.283); c.moveTo(s * 0.2, -s * 0.1); c.arc(s * 0.2, -s * 0.1, 3, 0, 6.283); c.moveTo(-s * 0.25, s * 0.15); c.quadraticCurveTo(0, s * 0.35, s * 0.25, s * 0.15); }
  if (kind === 'fish') { c.ellipse(-s * 0.15, 0, s * 0.75, s * 0.45, 0, 0, 6.283); c.moveTo(s * 0.55, 0); c.lineTo(s, -s * 0.4); c.lineTo(s, s * 0.4); c.closePath(); c.moveTo(-s * 0.5, -s * 0.1); c.arc(-s * 0.55, -s * 0.1, 6, 0, 6.283); }
  if (kind === 'house') { c.rect(-s * 0.7, -s * 0.1, s * 1.4, s); c.moveTo(-s * 0.9, -s * 0.05); c.lineTo(0, -s * 0.85); c.lineTo(s * 0.9, -s * 0.05); c.rect(-s * 0.18, s * 0.4, s * 0.36, s * 0.5); c.rect(-s * 0.55, s * 0.1, s * 0.28, s * 0.25); c.rect(s * 0.27, s * 0.1, s * 0.28, s * 0.25); }
  if (kind === 'flower') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * s * 0.75 + s * 0.3, Math.sin(a) * s * 0.75 - s * 0.2); c.arc(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45 - s * 0.2, s * 0.3, 0, 6.283); } c.moveTo(s * 0.25, -s * 0.2); c.arc(0, -s * 0.2, s * 0.25, 0, 6.283); c.moveTo(0, s * 0.05); c.lineTo(0, s); }
  c.stroke(); c.restore();
}
function Paint(env) {
  env.root.className = 'screen game paint';
  const BG = '#fffaf0';
  const S = makeCanvas(env, true), c = S.c;
  const P = makeCanvas(env, false); P.cv.classList.add('page');
  let page = 0;
  const clearAll = () => { c.fillStyle = BG; c.fillRect(0, 0, S.w, S.h); };
  S.onresize = (copy) => { clearAll(); if (copy) c.drawImage(copy, 0, 0, copy.width / S.dpr, copy.height / S.dpr); };
  P.onresize = () => drawPage(P.c, PAGES[page], P.w, P.h);
  clearAll();
  const brushes = new Map();
  let tool = 'rainbow', color = COLORS.red, hueSeed = rand(0, 360);
  const STAMPS = ['🐶', '🐱', '🐰', '🦋', '🌸', '🍓', '🐠', '🐥', '🌈', '🍭'];
  const W = () => clamp(Math.min(S.w, S.h) * 0.045, 26, 46);
  const strokeCol = (b) => (tool === 'rainbow' ? `hsl(${b.hue},92%,60%)` : color);
  const starAt = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); };
  const dab = (b, x, y) => {
    if (tool === 'stars') { starAt(x, y, rand(14, 26), `hsl(${(b.hue += 35) % 360},90%,60%)`); return; }
    if (tool === 'stamp') { drawSprite(c, pick(STAMPS), rand(60, 90), x, y); return; }
    c.fillStyle = strokeCol(b); c.beginPath(); c.arc(x, y, W() / 2, 0, 6.283); c.fill();
  };
  const seg = (b, x, y) => {
    const len = Math.hypot(x - b.x, y - b.y);
    if (len < 0.5) return;
    if (tool === 'stars' || tool === 'stamp') {
      b.acc += len; const gap = tool === 'stamp' ? 90 : 34;
      while (b.acc > gap) { b.acc -= gap; const k = 1 - b.acc / len; dab(b, b.x + (x - b.x) * k, b.y + (y - b.y) * k); if (tool === 'stamp') Snd.blip(rand(600, 900), 0.06); }
      b.x = x; b.y = y; return;
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = strokeCol(b); c.lineWidth = W();
    c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(x, y); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = W() * 0.22;
    c.beginPath(); c.moveTo(b.x - W() * 0.12, b.y - W() * 0.12); c.lineTo(x - W() * 0.12, y - W() * 0.12); c.stroke();
    b.hue = (b.hue + len * 0.45) % 360; b.x = x; b.y = y; b.dist += len;
    if (b.dist > 150) { b.dist = 0; Snd.bell(mtof(pentaMidi(Math.floor((1 - y / S.h) * 10), 67)), 0.07); }
  };
  /* Scratch-to-reveal: a hidden animal under a colourful cover; rubbing clears it. */
  const REVEALS = [['🐮', 'cow', 'Cow'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🦆', 'duck', 'Duck'], ['🐷', 'pig', 'Pig'],
    ['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'],
    ['🐴', 'horse', 'Horse'], ['🐑', 'sheep', 'Sheep'], ['🐥', 'chick', 'Chick'], ['🐻', 'bear', 'Bear']];
  const C2 = makeCanvas(env, false); C2.cv.classList.add('cover'); C2.cv.style.display = 'none';
  const rv = { on: false, i: randi(0, REVEALS.length - 1), grid: null, cols: 16, rows: 12, done: false };
  const paintCover = () => {
    const c2 = C2.c, w = C2.w, h = C2.h;
    c2.globalCompositeOperation = 'source-over';
    const g = c2.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#b794f6'); g.addColorStop(0.5, '#f78fb3'); g.addColorStop(1, '#7ed6df');
    c2.fillStyle = g; c2.fillRect(0, 0, w, h);
    c2.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 40; i++) { const x = rand(0, w), y = rand(0, h), r = rand(10, 26); c2.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; c2.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c2.fill(); }
    rv.grid = new Uint8Array(rv.cols * rv.rows); rv.done = false;
  };
  const drawHidden = () => {
    const [ch] = REVEALS[rv.i % REVEALS.length];
    c.fillStyle = BG; c.fillRect(0, 0, S.w, S.h);
    const g = c.createRadialGradient(S.w / 2, S.h * 0.47, 10, S.w / 2, S.h * 0.47, Math.min(S.w, S.h) * 0.6);
    g.addColorStop(0, '#fff7c2'); g.addColorStop(1, '#ffd6e8'); c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    drawSprite(c, ch, Math.min(S.w, S.h) * 0.55, S.w / 2, S.h * 0.47);
  };
  const startReveal = () => { rv.on = true; C2.cv.style.display = ''; drawPage(P.c, null, P.w, P.h); drawHidden(); paintCover(); Say.say('Who is hiding?', { delay: 150 }); };
  const stopReveal = () => { if (!rv.on) return; rv.on = false; C2.cv.style.display = 'none'; clearAll(); };
  const scratch = (x0, y0, x1, y1) => {
    const c2 = C2.c, R = clamp(Math.min(S.w, S.h) * 0.08, 46, 80);
    c2.globalCompositeOperation = 'destination-out'; c2.lineCap = 'round'; c2.lineWidth = R * 2;
    c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.stroke();
    c2.beginPath(); c2.arc(x1, y1, R, 0, 6.283); c2.fill();
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20));
    for (let k = 0; k <= steps; k++) {
      const x = x0 + (x1 - x0) * k / steps, y = y0 + (y1 - y0) * k / steps;
      for (let gy = 0; gy < rv.rows; gy++) for (let gx = 0; gx < rv.cols; gx++) {
        const cx = (gx + 0.5) * S.w / rv.cols, cy = (gy + 0.5) * S.h / rv.rows;
        if ((cx - x) ** 2 + (cy - y) ** 2 < R * R * 1.4) rv.grid[gy * rv.cols + gx] = 1;
      }
    }
    if (Math.random() < 0.15) Snd.blip(rand(700, 1100), 0.05);
    const cleared = rv.grid.reduce((a, v) => a + v, 0) / rv.grid.length;
    if (!rv.done && cleared > 0.55) {
      rv.done = true;
      const [, snd, name] = REVEALS[rv.i % REVEALS.length];
      env.tick(function fade(dt) { C2.cv.style.opacity = String(Math.max(0, (parseFloat(C2.cv.style.opacity || '1')) - dt * 2.5)); if (C2.cv.style.opacity === '0') return false; });
      Say.say(['Peekaboo!', name + '!']); setTimeout(() => speak(snd), 1300);
      burst(env.root, S.w / 2, S.h * 0.47, ['✨', '⭐', '💖'], 10, 220);
      env.later(() => celebrate(env, { then: () => { rv.i++; C2.cv.style.opacity = '1'; if (rv.on) { drawHidden(); paintCover(); Say.say('Who is hiding?', { delay: 150 }); } } }), 2200);
    }
  };
  env.on(env.root, 'pointerdown', (e) => {
    if (e.target.closest('.palette')) return;
    const p = pos(env, e);
    if (rv.on) { brushes.set(e.pointerId, { x: p.x, y: p.y, rv: true }); if (!rv.done) scratch(p.x, p.y, p.x, p.y); return; }
    hueSeed = (hueSeed + 47) % 360;
    const b = { x: p.x, y: p.y, hue: hueSeed, dist: 0, acc: 0 };
    brushes.set(e.pointerId, b);
    dab(b, p.x, p.y);
    Snd.bell(mtof(pentaMidi(Math.floor((1 - p.y / S.h) * 10), 67)), 0.09);
  });
  env.on(env.root, 'pointermove', (e) => {
    const b = brushes.get(e.pointerId); if (!b) return;
    if (b.rv) { const p = pos(env, e); if (!rv.done) scratch(b.x, b.y, p.x, p.y); b.x = p.x; b.y = p.y; return; }
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of (evs.length ? evs : [e])) { const p = pos(env, ce); seg(b, p.x, p.y); }
  });
  const end = (e) => brushes.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);

  const pal = el('div', 'palette', env.root);
  const items = [
    { k: 'rainbow', cls: 'sw rainbow', say: 'Rainbow!' },
    ...['red', 'orange', 'yellow', 'green', 'blue', 'purple'].map((n) => ({ k: 'color', col: COLORS[n], say: n[0].toUpperCase() + n.slice(1) + '!' })),
    { k: 'stars', icon: '⭐', say: 'Stars!' },
    { k: 'stamp', icon: '🐾', say: 'Stickers!' },
    { k: 'reveal', icon: '🎁', say: 'Who is hiding?' },
    { k: 'page', icon: '🖼️', say: 'Colour me in!' },
    { k: 'wipe', icon: '🧽', say: 'All clean!' },
  ];
  let wiping = false;
  const nodes = items.map((it) => {
    const b = el('div', it.cls || 'sw', pal);
    if (it.col) b.style.background = it.col;
    if (it.icon) el('span', '', b, it.icon);
    const m = env.mover(b);
    env.on(b, 'pointerdown', (e) => {
      e.stopPropagation(); m.press(0.82); setTimeout(() => m.release(), 120); Snd.blip(760, 0.1);
      if (it.k === 'reveal') { nodes.forEach((n) => n.classList.toggle('sel', n === b)); startReveal(); return; }
      if (it.k !== 'wipe') stopReveal();
      Say.say(it.say, { rate: 0.95 });
      if (it.k === 'page') { page = (page + 1) % PAGES.length; if (!PAGES[page]) page = 1; drawPage(P.c, PAGES[page], P.w, P.h); clearAll(); return; }
      if (it.k === 'wipe') {
        if (rv.on) { drawHidden(); paintCover(); C2.cv.style.opacity = '1'; return; }
        if (wiping) return; wiping = true; Snd.whoosh();
        const p = centerOf(b, env); let r = 0; const R = Math.hypot(S.w, S.h);
        env.tick(function wipe(dt) { r += R * dt * (reduced() ? 4 : 1.8); c.fillStyle = BG; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.283); c.fill(); if (r >= R) { clearAll(); wiping = false; return false; } });
        return;
      }
      tool = it.k; if (it.col) color = it.col;
      nodes.forEach((n) => n.classList.toggle('sel', n === b));
    });
    return b;
  });
  nodes[0].classList.add('sel');
  Say.say("Let's paint!", { delay: 200 });
}

/* ═══════════════════ 4. Peekaboo — find every friend, then more hiding spots ═══════════════════ */
const HIDERS = [
  ['🐮', 'cow', 'Cow'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🦆', 'duck', 'Duck'], ['🐑', 'sheep', 'Sheep'], ['🐷', 'pig', 'Pig'], ['🐥', 'chick', 'Chick'],
  ['🐸', 'frog', 'Frog'], ['🐻', 'bear', 'Bear'], ['🐵', 'monkey', 'Monkey'], ['🐘', 'elephant', 'Elephant'], ['🐰', 'bunny', 'Bunny'], ['🐼', 'bear', 'Panda'],
  ['🦁', 'lion', 'Lion'], ['🐯', 'tiger', 'Tiger'], ['🦉', 'owl', 'Owl'], ['🐭', 'mouse', 'Mouse'], ['🐴', 'horse', 'Horse'], ['🦒', 'bunny', 'Giraffe'], ['🐧', 'chick', 'Penguin'],
];
const COVERS = [
  { ch: '🌳', bg: 'linear-gradient(180deg,#cdeeff 60%,#9fdc7c 60%)', move: { x: 0.62, y: 0.05, r: 14 } },
  { ch: '☁️', bg: 'linear-gradient(180deg,#a8dcff,#dff2ff)', move: { x: 0, y: -0.68, r: 0 } },
  { ch: '🚪', bg: 'linear-gradient(180deg,#ffd9b0,#ffc790)', move: { x: -0.62, y: 0, r: -6 } },
  { ch: '🎁', bg: 'linear-gradient(180deg,#ffe0f0,#ffc4e1)', move: { x: 0, y: -0.7, r: 24 } },
  { ch: '🌷', bg: 'linear-gradient(180deg,#fff4c4 60%,#b7e48c 60%)', move: { x: 0, y: 0.68, r: 0 } },
  { ch: '⛺', bg: 'linear-gradient(180deg,#d9f0ff 62%,#bfe39a 62%)', move: { x: 0.62, y: 0, r: 8 } },
  { ch: '🏠', bg: 'linear-gradient(180deg,#e3f4ff 62%,#a9dc85 62%)', move: { x: -0.62, y: 0, r: -8 } },
  { ch: '🌵', bg: 'linear-gradient(180deg,#ffe9c2 62%,#f2cf8a 62%)', move: { x: 0.62, y: 0, r: 12 } },
  { ch: '🧺', bg: 'linear-gradient(180deg,#fff0d9,#ffd9a8)', move: { x: 0, y: 0.7, r: 0 } },
  { ch: '🍄', bg: 'linear-gradient(180deg,#e8ffe0 62%,#9fd77f 62%)', move: { x: -0.62, y: 0.05, r: -14 } },
  { ch: '🏰', bg: 'linear-gradient(180deg,#e6e0ff 62%,#b6e39a 62%)', move: { x: 0, y: -0.7, r: 0 } },
  { ch: '☂️', bg: 'linear-gradient(180deg,#d6efff,#bfe3ff)', move: { x: 0, y: -0.7, r: 30 } },
];
const PEEK_COUNTS = [4, 6, 6, 9];

/* ═══════════════════ 5. Smash keys — mash away; catch the sparkle key to level up ═══════════════════ */
const KEY_THEMES = [
  ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5', '#f15bb5', '#00c2d1'],
  ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
  ['#03045e', '#0077b6', '#00b4d8', '#48cae4', '#90e0ef', '#0096c7', '#023e8a', '#ade8f4'],
  ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff', '#06d6a0', '#ef476f', '#ffd166'],
];
const KEY_POPS = ['🐶', '🐱', '🦆', '🐸', '🚗', '🍎', '🐠', '🦋', '🐰', '🚂', '🍓', '🐥', '🌈', '🐵', '⚽', '🌸', '🐢', '🎈', '🦁', '🍌', '🐷', '🚀', '🐮', '🐳'];
const KEY_BG = ['#2c2541', '#3a2f5c', '#06213a', '#1b1030'];
function Keys(env) {
  env.root.className = 'screen game keys';
  const grid = el('div', 'kgrid', env.root);
  const hud = makeHud(env, 5);
  const marks = ['', 'sq', 'st', 'hr'];
  const timbres = ['bell', 'marimba', 'pluck', 'boop'];
  let theme = 0, star = null, starTimer = 0;
  const colorNameOf = (hex) => { const i = KEY_THEMES[0].indexOf(hex); return ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Teal'][i] || null; };
  const keys = [];
  for (let i = 0; i < 24; i++) {
    const k = el('div', 'key', grid);
    el('i', marks[i % 4], k);
    const m = env.mover(k);
    const note = mtof(pentaMidi(23 - i, 55));
    const kind = (i * 7) % 4, timbre = timbres[Math.floor(i / 6) % 4];
    let litT = 0;
    const key = { k, m, i, ci: (i * 3 + Math.floor(i / 6)) % 8 };
    key.hit = () => {
      m.press(0.86);
      if (kind === 0) m.wiggle(10); else if (kind === 1) m.spin(); else if (kind === 2) m.jump(30); else m.pulse(0.35);
      Snd[timbre](note);
      k.classList.add('lit'); clearTimeout(litT); litT = setTimeout(() => { k.classList.remove('lit'); m.release(); }, 160);
      const p = centerOf(k, env);
      if (key === star) {
        burst(env.root, p.x, p.y, ['⭐', '🌟', '✨', '💖'], 10, 180); Snd.sparkle();
        if (hud.add('#ffc53d')) {
          star.k.classList.remove('star'); star = null;
          env.later(() => celebrate(env, { then: () => { hud.levelUp(); hud.reset(5); theme = (theme + 1) % KEY_THEMES.length; paint(); moveStar(); } }), 300);
        } else { Say.say(pick(['Star!', 'Yay!', 'Sparkle!']), { polite: true }); moveStar(); }
      } else {
        burst(env.root, p.x, p.y, [KEY_POPS[key.i % KEY_POPS.length]], 1, 150); burst(env.root, p.x, p.y, ['✨', '⭐'], 2, 90);
        const cn = theme === 0 ? colorNameOf(KEY_THEMES[0][key.ci]) : null;
        if (cn) Say.say(cn + '!', { polite: true, rate: 1 });
      }
    };
    keys.push(key);
  }
  const paint = () => {
    env.root.style.background = KEY_BG[theme];
    keys.forEach((key) => key.k.style.setProperty('--c', KEY_THEMES[theme][key.ci]));
  };
  const moveStar = () => {
    if (star) star.k.classList.remove('star');
    star = pick(keys.filter((x) => x !== star)); star.k.classList.add('star');
    clearTimeout(starTimer); starTimer = env.later(moveStar, 5000);
  };
  paint(); moveStar();
  Say.say('Find the sparkly star!', { delay: 200 });
  const over = new Map();
  const keyAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const k = t && t.closest ? t.closest('.key') : null; return k && keys.find((x) => x.k === k); };
  env.on(env.root, 'pointerdown', (e) => { const k = keyAt(e); over.set(e.pointerId, k); if (k) k.hit(); });
  env.on(env.root, 'pointermove', (e) => {
    if (!over.has(e.pointerId)) return;
    const k = keyAt(e);
    if (k && k !== over.get(e.pointerId)) k.hit();
    over.set(e.pointerId, k);
  });
  const end = (e) => over.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}

/* ═══════════════════ 6. Rainbow xylophone — follow the light to play real songs ═══════════════════ */
// Bars: 0=C 1=D 2=E 3=F 4=G 5=A 6=B 7=C'
const SONGS = [
  { name: 'Twinkle Twinkle Little Star', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { name: 'Mary had a little lamb', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] },
  { name: 'Old MacDonald', notes: [4, 4, 4, 1, 2, 2, 1, 6, 6, 5, 5, 4] },
  { name: 'Row row row your boat', notes: [0, 0, 0, 1, 2, 2, 1, 2, 3, 4] },
  { name: 'The wheels on the bus', notes: [0, 3, 3, 3, 3, 5, 7, 5, 3] },
];
function Xylophone(env) {
  env.root.className = 'screen game xylo';
  addScene(env, 'dusk');
  const row = el('div', 'xrow', env.root);
  const rail1 = el('div', 'xrails', env.root), rail2 = el('div', 'xrails', env.root);
  const bird = el('div', 'xbird', env.root, '🐤');
  const bm = env.mover(bird);
  const hud = makeHud(env, SONGS[0].notes.length);
  const colors = ['#ff4d4d', '#ff8c1a', '#ffd21a', '#5ccf4a', '#22b8cf', '#3d7bff', '#8f5cff', '#e05cd6'];
  const notes = [60, 62, 64, 65, 67, 69, 71, 72];
  let song = 0, step = 0, autoplay = false;
  const bars = colors.map((col, i) => {
    const b = el('div', 'bar', row);
    b.style.setProperty('--c', col);
    b.style.height = (88 - i * 5) + '%';
    const ani = el('div', 'xani', b, ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐵', '🐥'][i]);
    const am = env.mover(ani);
    const m = env.mover(b);
    let lt = 0;
    const bar = { b, m, i };
    bar.hit = (fromSong = false) => {
      m.s.cfg(1, 0.12); m.s.t = 0.95; m.kick();
      m.y.cfg(0.5, 0.35); m.y.vel += 260; m.kick();
      Snd.xylo(mtof(notes[i] + 12)); am.jump(46); am.wiggle(8);
      b.classList.add('lit'); clearTimeout(lt); lt = setTimeout(() => { b.classList.remove('lit'); m.release(); }, 150);
      const p = centerOf(b, env); burst(env.root, p.x, p.y - b.clientHeight * 0.3, ['🎵', '🎶'], fromSong ? 3 : 2, 120);
    };
    return bar;
  });
  const target = () => bars[SONGS[song].notes[step]];
  const showTarget = () => {
    bars.forEach((x) => x.b.classList.remove('target'));
    if (autoplay) return;
    const t = target(); t.b.classList.add('target');
    const p = centerOf(t.b, env);
    bm.x.cfg(0.75, 0.4); bm.y.cfg(0.75, 0.4); bm.x.t = p.x - 32; bm.y.t = p.y - p.h / 2 - 78; bm.kick();
    bm.squash(0.3);
  };
  const startSong = () => {
    step = 0; hud.reset(SONGS[song].notes.length);
    Say.say("Let's play " + SONGS[song].name + '!', { delay: 150 });
    showTarget();
  };
  const finale = () => {
    autoplay = true; showTarget();
    const ns = SONGS[song].notes;
    ns.forEach((n, k) => env.later(() => bars[n].hit(true), 380 * k + 300));
    env.later(() => celebrate(env, {
      line: pick(['Beautiful music!', 'You played a song!', 'Bravo, Zoey!']),
      then: () => { hud.levelUp(); song = (song + 1) % SONGS.length; autoplay = false; startSong(); },
    }), 380 * ns.length + 500);
  };
  const tap = (bar) => {
    if (autoplay) { bar.hit(); return; }
    { // magic mode: whatever bar she taps, the song's next note plays (on its own bar)
      const tb = target();
      if (bar !== tb) { bar.m.s.cfg(1, 0.12); bar.m.s.t = 0.96; bar.m.kick(); setTimeout(() => bar.m.release(), 120); }
      tb.hit(true); hud.add(colors[tb.i]); step++;
      if (step >= SONGS[song].notes.length) finale(); else showTarget();
    }
  };
  const placeRails = () => {
    const r = row.getBoundingClientRect(), rr = env.root.getBoundingClientRect();
    const top = r.top - rr.top, h = r.height;
    rail1.style.top = (top + h * 0.5 - h * 0.3) + 'px';
    rail2.style.top = (top + h * 0.5 + h * 0.28) + 'px';
    if (!autoplay) showTarget();
  };
  requestAnimationFrame(() => { placeRails(); const p = centerOf(target().b, env); bm.x.snap(p.x - 32); bm.y.snap(p.y - p.h / 2 - 78); bm.apply(); });
  env.on(window, 'resize', () => requestAnimationFrame(placeRails));
  startSong();
  const over = new Map();
  const barAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const b = t && t.closest ? t.closest('.bar') : null; return b && bars.find((x) => x.b === b); };
  env.on(env.root, 'pointerdown', (e) => { const b = barAt(e); over.set(e.pointerId, b); if (b) tap(b); });
  env.on(env.root, 'pointermove', (e) => {
    if (!over.has(e.pointerId)) return;
    const b = barAt(e);
    if (b && b !== over.get(e.pointerId)) tap(b);
    over.set(e.pointerId, b);
  });
  const end = (e) => over.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}
