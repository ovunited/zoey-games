/* Zoey's Games — animals, bubbles, paint, peekaboo, keys, xylophone. */
'use strict';

/* ═══════════════════ 1. Animal friends (3 worlds, tap them all to move on) ═══════════════════ */
const ANIMAL_SETS = [
  { scene: 'meadow', list: [['🐮', 'cow', 'Cow'], ['🐷', 'pig', 'Pig'], ['🐑', 'sheep', 'Sheep'], ['🦆', 'duck', 'Duck'], ['🐴', 'horse', 'Horse'], ['🐓', 'rooster', 'Rooster'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty']] },
  { scene: 'jungle', list: [['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🐯', 'tiger', 'Tiger'], ['🐻', 'bear', 'Bear'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'], ['🦓', 'zebra', 'Zebra']] },
  { scene: 'garden', list: [['🐰', 'bunny', 'Bunny'], ['🐭', 'mouse', 'Mouse'], ['🐦', 'bird', 'Birdie'], ['🐥', 'chick', 'Chick'], ['🦜', 'parrot', 'Parrot'], ['🐝', 'bee', 'Bee'], ['🦃', 'turkey', 'Turkey'], ['🐐', 'goat', 'Goat']] },
];
function Animals(env) {
  env.root.className = 'screen game';
  let sceneEl = addScene(env, 'meadow');
  const grid = el('div', 'agrid', env.root);
  const hud = makeHud(env, 8);
  let setIdx = 0, spots = [];
  const build = () => {
    const set = ANIMAL_SETS[setIdx % ANIMAL_SETS.length];
    sceneEl.remove(); sceneEl = addScene(env, set.scene); env.root.prepend(sceneEl);
    grid.innerHTML = ''; hud.reset(8);
    spots = shuffle(set.list).map(([ch, voice, name], i) => {
      const spot = el('div', 'spot', grid);
      el('div', 'shadow', spot);
      const breathe = el('div', 'breathe', spot);
      breathe.style.animationDelay = `-${(i * 0.37).toFixed(2)}s`;
      const face = el('div', 'aface', breathe, ch);
      const tick = el('div', 'tick', spot, '⭐');
      const m = env.mover(face, { s: 0, y: -120 });
      const tm = env.mover(tick, { s: 0 });
      env.later(() => { m.s.cfg(0.55, 0.45); m.y.cfg(0.6, 0.5); m.s.t = 1; m.y.t = 0; m.kick(); }, 80 * i);
      return { spot, face, m, tm, voice, name, got: false };
    });
  };
  build();
  Say.say('Tap the animals!', { delay: 200 });
  const play = (s) => {
    s.m.press(0.9); s.m.squash(0.4); s.m.jump(34); s.m.wiggle(8);
    Say.say(s.name + '!', { rate: 0.9 });
    setTimeout(() => speak(s.voice), 650);
    const p = centerOf(s.spot, env);
    burst(env.root, p.x, p.y - 30, ['🎵', '🎶', '💛', '✨'], 4);
    if (!s.got) {
      s.got = true; s.tm.s.cfg(0.45, 0.45); s.tm.s.t = 1; s.tm.kick();
      if (hud.add(pick(Object.values(COLORS)))) {
        env.later(() => celebrate(env, {
          then: () => {
            hud.levelUp(); setIdx++;
            spots.forEach((x, i) => env.later(() => { x.m.y.cfg(1, 0.4); x.m.y.t = -160; x.m.o.t = 0; x.m.kick(); }, i * 60));
            env.later(build, 700);
          },
        }), 1300);
      }
    }
  };
  env.on(env.root, 'pointerdown', (e) => { const sp = e.target.closest('.spot'); const s = sp && spots.find((x) => x.spot === sp); if (s) play(s); });
  const up = (e) => { const sp = e.target.closest && e.target.closest('.spot'); const s = sp && spots.find((x) => x.spot === sp); if (s) s.m.release(); };
  env.on(env.root, 'pointerup', up); env.on(env.root, 'pointercancel', up);
  makeHint(env, () => { const s = spots.find((x) => !x.got); return s && centerOf(s.spot, env); });
}

/* ═══════════════════ 2. Bubble pop — count to ten, then faster ═══════════════════ */
const BUBBLE_SKINS = [null, ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐥', '🐵'], ['🍓', '🍎', '🍌', '🍊', '🍇', '🍉', '🍒'], ['⭐', '🌟', '💖', '🌈', '🦋', '🌸']];
function Bubbles(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const hud = makeHud(env, 10);
  let level = 1, busy = false;
  const speed = () => Math.min(2.6, 1 + 0.22 * (level - 1));
  const maxB = () => Math.min(26, 12 + level * 2);
  const bubbles = [], bits = [];
  const spawn = (x, y, r, blown = false) => {
    if (bubbles.length >= maxB() + 6) return;
    const skins = BUBBLE_SKINS[(level - 1) % BUBBLE_SKINS.length];
    bubbles.push({
      x, y, r: r || rand(46, 86) * (level > 4 ? 0.9 : 1), hue: rand(0, 360), ph: rand(0, 6.28), vy: rand(40, 75) * speed(),
      grow: blown ? 0.2 : 1, face: skins ? pick(skins) : null, gold: level >= 3 && Math.random() < 0.08,
    });
  };
  for (let i = 0; i < 9; i++) spawn(rand(60, S.w - 60), rand(S.h * 0.25, S.h + 60));
  let acc = 0;
  const popAt = (x, y) => {
    let hit = false;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i], R = b.r * b.grow + 30;
      if ((b.x - x) ** 2 + (b.y - y) ** 2 >= R * R) continue;
      bubbles.splice(i, 1); hit = true;
      Snd.pop(b.r / 55);
      const n = reduced() ? 6 : 14;
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; bits.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * rand(80, 240), vy: Math.sin(a) * rand(80, 240), life: 0.5, hue: b.gold ? 48 : b.hue }); }
      bits.push({ ring: true, x: b.x, y: b.y, r: b.r, life: 0.35, hue: b.gold ? 48 : b.hue });
      if (busy) continue;
      const col = `hsl(${b.hue},85%,55%)`;
      hud.add(b.gold ? '#ffc53d' : col);
      const n2 = hud.count;
      bigNumber(env, n2, b.x, b.y, b.gold ? '#f5a700' : col);
      Say.say(NUM_WORDS[n2] || String(n2), { rate: 1 });
      Snd.count(n2);
      if (b.gold) Snd.sparkle();
      if (hud.full) {
        busy = true;
        env.later(() => celebrate(env, {
          line: pick(['Ten! Yay!', 'You counted to ten!', 'Ten bubbles! Hooray!']),
          then: () => { level = hud.levelUp(); hud.reset(10); busy = false; Say.say('Faster!', { delay: 100 }); },
        }), 500);
      }
    }
    return hit;
  };
  const live = new Map();
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e); live.set(e.pointerId, p);
    if (!popAt(p.x, p.y)) { spawn(p.x, p.y, rand(44, 70), true); Snd.blip(rand(500, 800), 0.1); }
  });
  env.on(env.root, 'pointermove', (e) => { if (!live.has(e.pointerId)) return; const p = pos(env, e); popAt(p.x, p.y); });
  const end = (e) => live.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
  Say.say('Pop the bubbles, and count!', { delay: 200 });

  env.tick((dt, t) => {
    acc += dt;
    if (acc > Math.max(0.22, 0.6 - 0.05 * level) && bubbles.length < maxB()) { acc = 0; spawn(rand(50, S.w - 50), S.h + 90); }
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#9fdcff'); g.addColorStop(0.6, '#d8f1ff'); g.addColorStop(1, '#ffe3f1');
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    c.save(); c.globalAlpha = 0.12; c.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { const x = (i / 5) * S.w + Math.sin(t * 0.15 + i) * 40; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 220, S.h); c.lineTo(x + 120, S.h); c.fill(); }
    c.restore();
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.grow = Math.min(1, b.grow + dt * 2.2);
      b.y -= b.vy * dt; b.x += Math.sin(t * 1.3 + b.ph) * 18 * dt;
      if (b.y < -b.r - 20) { bubbles.splice(i, 1); continue; }
      const r = b.r * (reduced() ? 1 : (0.3 + 0.7 * b.grow));
      const rg = c.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.1, b.x, b.y, r);
      if (b.gold) { rg.addColorStop(0, 'rgba(255,255,235,0.95)'); rg.addColorStop(0.6, 'rgba(255,214,80,0.55)'); rg.addColorStop(1, 'rgba(245,167,0,0.8)'); }
      else { rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(0.55, `hsla(${b.hue},90%,85%,0.22)`); rg.addColorStop(1, `hsla(${(b.hue + 60) % 360},90%,70%,0.55)`); }
      c.fillStyle = rg; c.beginPath(); c.arc(b.x, b.y, r, 0, 6.283); c.fill();
      c.lineWidth = 3; c.strokeStyle = b.gold ? 'rgba(245,167,0,0.9)' : `hsla(${b.hue},80%,70%,0.6)`; c.stroke();
      if (b.face) { c.globalAlpha = 0.95; drawSprite(c, b.face, r * 0.95, b.x, b.y + r * 0.05); c.globalAlpha = 1; }
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(b.x - r * 0.4, b.y - r * 0.45, r * 0.18, r * 0.1, -0.6, 0, 6.283); c.fill();
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]; p.life -= dt;
      if (p.life <= 0) { bits.splice(i, 1); continue; }
      if (p.ring) { p.r += 220 * dt; c.strokeStyle = `hsla(${p.hue},80%,65%,${p.life * 2})`; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.stroke(); }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; c.fillStyle = `hsla(${p.hue},85%,60%,${p.life * 2})`; c.beginPath(); c.arc(p.x, p.y, 6, 0, 6.283); c.fill(); }
    }
  });
}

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
  env.on(env.root, 'pointerdown', (e) => {
    if (e.target.closest('.palette')) return;
    const p = pos(env, e);
    hueSeed = (hueSeed + 47) % 360;
    const b = { x: p.x, y: p.y, hue: hueSeed, dist: 0, acc: 0 };
    brushes.set(e.pointerId, b);
    dab(b, p.x, p.y);
    Snd.bell(mtof(pentaMidi(Math.floor((1 - p.y / S.h) * 10), 67)), 0.09);
  });
  env.on(env.root, 'pointermove', (e) => {
    const b = brushes.get(e.pointerId); if (!b) return;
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
      Say.say(it.say, { rate: 0.95 });
      if (it.k === 'page') { page = (page + 1) % PAGES.length; if (!PAGES[page]) page = 1; drawPage(P.c, PAGES[page], P.w, P.h); clearAll(); return; }
      if (it.k === 'wipe') {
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
function Peekaboo(env) {
  env.root.className = 'screen game peek';
  addScene(env, 'garden');
  const grid = el('div', 'pgrid', env.root);
  const hud = makeHud(env, 4);
  let level = 1, slots = [], pool = [];
  const nextHider = () => { if (!pool.length) pool = shuffle(HIDERS); return pool.pop(); };
  const build = () => {
    const n = PEEK_COUNTS[Math.min(level - 1, PEEK_COUNTS.length - 1)];
    grid.innerHTML = ''; grid.dataset.n = n; hud.reset(n);
    slots = shuffle(COVERS).slice(0, n).map((cv, i) => {
      const slot = el('div', 'pslot', grid);
      slot.style.setProperty('--bg', cv.bg);
      const an = el('div', 'panimal', slot); const co = el('div', 'pcover', slot, cv.ch);
      const am = env.mover(an, { s: 0.3, o: 0, y: 30 }); const cm = env.mover(co, { s: 0 });
      env.later(() => { cm.s.cfg(0.55, 0.45); cm.s.t = 1; cm.kick(); }, 70 * i);
      const st = { slot, an, co, am, cm, cv, found: false, hider: nextHider() };
      an.textContent = st.hider[0];
      return st;
    });
  };
  const open = (st) => {
    const w = st.slot.clientWidth, h = st.slot.clientHeight, mv = st.cv.move;
    if (!st.found) {
      st.found = true;
      st.cm.x.cfg(0.85, 0.35); st.cm.y.cfg(0.85, 0.35); st.cm.r.cfg(0.85, 0.35);
      st.cm.x.t = mv.x * w; st.cm.y.t = mv.y * h; st.cm.r.t = mv.r; st.cm.kick();
      st.am.s.cfg(0.5, 0.42); st.am.o.cfg(1, 0.2); st.am.y.cfg(0.6, 0.4);
      st.am.s.t = 1; st.am.o.t = 1; st.am.y.t = 0; st.am.kick();
      Say.say('Peekaboo! ' + st.hider[2] + '!', { rate: 0.95, pitch: 1.25 });
      setTimeout(() => speak(st.hider[1]), 1300);
      const p = centerOf(st.slot, env); burst(env.root, p.x, p.y, ['✨', '💖', '⭐'], 6);
      st.an.classList.add('happy');
      if (hud.add(pick(Object.values(COLORS)))) {
        env.later(() => celebrate(env, {
          line: pick(['You found them all!', 'Found everyone! Yay!', 'Hooray, Zoey!']),
          then: () => {
            level = hud.levelUp();
            slots.forEach((x) => { x.am.s.t = 0; x.am.o.t = 0; x.am.kick(); x.cm.s.t = 0; x.cm.kick(); });
            env.later(build, 450);
          },
        }), 1500);
      }
    } else {
      st.am.wiggle(14); st.am.pulse(0.3); st.am.squash(0.3); speak(st.hider[1]); Say.say(st.hider[2] + '!', { polite: true });
    }
  };
  build();
  Say.say('Who is hiding?', { delay: 200 });
  env.on(env.root, 'pointerdown', (e) => {
    const s = e.target.closest('.pslot'); if (!s) return;
    const st = slots.find((x) => x.slot === s);
    if (st) { st.cm.press(0.95); setTimeout(() => st.cm.release(), 90); open(st); }
  });
  makeHint(env, () => { const s = slots.find((x) => !x.found); return s && centerOf(s.slot, env); });
}

/* ═══════════════════ 5. Smash keys — mash away; catch the sparkle key to level up ═══════════════════ */
const KEY_THEMES = [
  ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5', '#f15bb5', '#00c2d1'],
  ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
  ['#03045e', '#0077b6', '#00b4d8', '#48cae4', '#90e0ef', '#0096c7', '#023e8a', '#ade8f4'],
  ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff', '#06d6a0', '#ef476f', '#ffd166'],
];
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
        burst(env.root, p.x, p.y, ['✨', '⭐', '💖', '🎈'], 2, 100);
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
    const m = env.mover(b);
    let lt = 0;
    const bar = { b, m, i };
    bar.hit = (fromSong = false) => {
      m.s.cfg(1, 0.12); m.s.t = 0.95; m.kick();
      m.y.cfg(0.5, 0.35); m.y.vel += 260; m.kick();
      Snd.xylo(mtof(notes[i] + 12));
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
    if (bar === target()) {
      bar.hit(true); hud.add(colors[bar.i]); step++;
      if (step >= SONGS[song].notes.length) finale(); else showTarget();
    } else bar.hit();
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
