/* Zoey's Games — sea, shapes, fireworks, feed, puzzle, balloons. */
'use strict';

/* ═══════════════════ 7. Under the sea — new friends swim in as you play ═══════════════════ */
const SEA_FRIENDS = [
  ['🐠', 'Fish'], ['🐢', 'Turtle'], ['🐟', 'Fish'], ['🐡', 'Puffer fish'],
  ['🐙', 'Octopus'], ['🐬', 'Dolphin'], ['🐳', 'Whale'], ['🦭', 'Seal'],
  ['🐢', 'Turtle'], ['🦈', 'Shark'], ['🐠', 'Fish'], ['🦑', 'Squid'],
];

/* ═══════════════════ 8. Shape friends — cute shapes, 2 → 6 per level ═══════════════════ */
function starPath(cx = 50, cy = 52, ro = 47, ri = 20) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); }
  return d + 'Z';
}
function polyPath(n, r = 45, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }
  return d + 'Z';
}
const SHAPE_POOL = [
  { id: 'circle', name: 'Circle', cname: 'Red', col: '#ff5d73', svg: '<circle cx="50" cy="50" r="44"/>' },
  { id: 'square', name: 'Square', cname: 'Blue', col: '#4d96ff', svg: '<rect x="8" y="8" width="84" height="84" rx="14"/>' },
  { id: 'tri', name: 'Triangle', cname: 'Green', col: '#3cc56b', svg: '<path d="M50 8 L94 88 L6 88 Z" stroke-linejoin="round" stroke-width="10"/>' },
  { id: 'star', name: 'Star', cname: 'Yellow', col: '#ffc53d', svg: `<path d="${starPath()}" stroke-linejoin="round" stroke-width="8"/>` },
  { id: 'heart', name: 'Heart', cname: 'Pink', col: '#ff6fb5', svg: '<path d="M50 90 C14 66 4 46 4 30 C4 14 17 5 30 5 C40 5 47 11 50 19 C53 11 60 5 70 5 C83 5 96 14 96 30 C96 46 86 66 50 90 Z"/>' },
  { id: 'diamond', name: 'Diamond', cname: 'Purple', col: '#9b5de5', svg: '<path d="M50 4 L92 50 L50 96 L8 50 Z" stroke-linejoin="round" stroke-width="8"/>' },
  { id: 'hex', name: 'Hexagon', cname: 'Orange', col: '#ff9a2e', svg: `<path d="${polyPath(6, 46, 0)}" stroke-linejoin="round" stroke-width="8"/>` },
  { id: 'moon', name: 'Moon', cname: 'Teal', col: '#16c2c2', svg: '<path d="M62 6 A44 44 0 1 0 94 70 A36 36 0 1 1 62 6 Z"/>' },
];
const SHAPE_LEVELS = [['circle', 'square'], ['circle', 'square', 'tri'], ['circle', 'square', 'tri', 'star'], ['circle', 'square', 'tri', 'star', 'heart'], ['circle', 'tri', 'star', 'heart', 'diamond', 'square']];
const FACE = `<g class="face"><g class="eyes"><ellipse cx="38" cy="46" rx="6" ry="7.5" fill="#2b1d33"/><ellipse cx="62" cy="46" rx="6" ry="7.5" fill="#2b1d33"/><circle cx="40" cy="43.5" r="2.2" fill="#fff"/><circle cx="64" cy="43.5" r="2.2" fill="#fff"/></g>
  <path d="M42 58 Q50 66 58 58" stroke="#2b1d33" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="58" r="5" fill="#fff" opacity="0.35"/><circle cx="70" cy="58" r="5" fill="#fff" opacity="0.35"/></g>`;

/* ═══════════════════ 9. Fireworks — colours named, shapes unlocked, a finale every 10 ═══════════════════ */
function Fireworks(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const hud = makeHud(env, 10);
  let level = 1, busy = false;
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.8, 2.2), ph: rand(0, 6.28) }));
  const rockets = [], parts = [];
  const PAL = [['Pink', '#ff5d8f', '#ffd1e0'], ['Yellow', '#ffd93d', '#fff6c2'], ['Green', '#6bcb77', '#d4ffd9'], ['Blue', '#4dc3ff', '#d6f3ff'], ['Purple', '#b18cff', '#efe6ff'], ['Orange', '#ff9f43', '#ffe4c7'], ['Red', '#ff4d5e', '#ffd0d4']];
  const shapePt = (kind, a) => {
    if (kind === 'heart') { const t = a; return [16 * Math.sin(t) ** 3 / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }
    if (kind === 'star') { const k = Math.floor(a / (Math.PI / 5)), f = (a % (Math.PI / 5)) / (Math.PI / 5); const r0 = k % 2 ? 0.45 : 1, r1 = k % 2 ? 1 : 0.45; const r = r0 + (r1 - r0) * f; return [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r]; }
    return [Math.cos(a), Math.sin(a)];
  };
  const explode = (x, y, quiet = false) => {
    const [name, a, b] = pick(PAL);
    let n = reduced() ? 30 : 56;
    if (parts.length > 600) n = 18;
    const kinds = ['burst', 'ring'].concat(level >= 2 ? ['heart'] : [], level >= 3 ? ['star'] : []);
    const kind = pick(kinds);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 6.283;
      let vx, vy;
      if (kind === 'burst') { const sp = rand(60, 300); vx = Math.cos(ang + rand(-0.05, 0.05)) * sp; vy = Math.sin(ang) * sp; }
      else { const [px, py] = shapePt(kind, ang); const sp = 250; vx = px * sp; vy = py * sp; }
      parts.push({ x, y, px: x, py: y, vx, vy, life: rand(1.2, 1.8), max: 1.8, col: Math.random() < 0.7 ? a : b, r: rand(2.5, 4.5), g: kind === 'burst' ? 90 : 40 });
    }
    Snd.boom(); Snd.crackle();
    if (!quiet) Say.say(name + '!', { polite: true, rate: 1 });
    return a;
  };
  const launch = (x, y, counted = true) => {
    const sx = clamp(x + rand(-60, 60), 20, S.w - 20);
    rockets.push({ sx, sy: S.h + 10, tx: x, ty: y, t: 0, dur: rand(0.42, 0.55), x: sx, y: S.h, counted });
    Snd.whistle();
  };
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e);
    if (rockets.length > 14) { explode(p.x, p.y); return; }
    launch(p.x, p.y, true);
    for (let i = 0; i < 8; i++) { const a = rand(0, 6.283), sp = rand(40, 120); parts.push({ x: p.x, y: p.y, px: p.x, py: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, max: 0.4, col: '#fff', r: 2.5, g: 90 }); }
  });
  const counted = (col) => {
    if (busy) return;
    hud.add(col);
    if (hud.full) {
      busy = true;
      for (let i = 0; i < 12; i++) env.later(() => launch(rand(S.w * 0.15, S.w * 0.85), rand(S.h * 0.15, S.h * 0.5), false), 250 + i * 220);
      env.later(() => celebrate(env, { line: pick(['Wow! Fireworks show!', 'Hooray!', 'Beautiful!']), then: () => { level = hud.levelUp(); hud.reset(10); busy = false; } }), 3000);
    }
  };
  Say.say('Tap the sky!', { delay: 200 });
  const skyBg = makeLayer(S, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b0a2a'); g.addColorStop(1, '#2b1d5c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const st of stars) { c.globalAlpha = 0.4 + 0.5 * Math.random(); c.fillStyle = '#fff'; c.beginPath(); c.arc(st.x * w, st.y * h, st.r, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(w * 0.86, h * 0.16, 38, 0, 6.283); c.fill();
    c.fillStyle = '#16113a'; c.beginPath(); c.arc(w * 0.86 + 16, h * 0.16 - 10, 36, 0, 6.283); c.fill();
    c.fillStyle = '#160f35'; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 30) c.lineTo(x, h * 0.9 - Math.sin(x * 0.006) * h * 0.04 - Math.sin(x * 0.017) * 12);
    c.lineTo(w, h); c.fill();
  });
  env.tick((dt, t) => {
    c.globalCompositeOperation = 'source-over';
    skyBg();
    c.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.t += dt;
      const k = Math.min(1, r.t / r.dur), e = 1 - (1 - k) * (1 - k);
      const nx = r.sx + (r.tx - r.sx) * e, ny = r.sy + (r.ty - r.sy) * e;
      c.strokeStyle = 'rgba(255,230,180,0.8)'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(nx, ny); c.stroke();
      r.x = nx; r.y = ny;
      if (k >= 1) { rockets.splice(i, 1); const col = explode(r.tx, r.ty, !r.counted); if (r.counted) counted(col); }
    }
    const drag = Math.pow(0.12, dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, p.life / p.max * 1.6); c.strokeStyle = p.col; c.lineWidth = p.r * 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.px - p.vx * 0.03, p.py - p.vy * 0.03); c.lineTo(p.x, p.y); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });
}

/* ═══════════════════ 10. Feed the animals — any food at first, then their favourite ═══════════════════ */
const EATERS = [
  { ch: '🐰', v: 'bunny', name: 'Bunny', fav: '🥕', food: 'carrot' },
  { ch: '🐵', v: 'monkey', name: 'Monkey', fav: '🍌', food: 'banana' },
  { ch: '🐭', v: 'mouse', name: 'Mouse', fav: '🧀', food: 'cheese' },
  { ch: '🐶', v: 'dog', name: 'Doggy', fav: '🦴', food: 'bone' },
  { ch: '🐻', v: 'bear', name: 'Bear', fav: '🍯', food: 'honey' },
  { ch: '🐱', v: 'cat', name: 'Kitty', fav: '🐟', food: 'fish' },
  { ch: '🐼', v: 'bear', name: 'Panda', fav: '🎋', food: 'bamboo' },
  { ch: '🐦', v: 'bird', name: 'Birdie', fav: '🍓', food: 'strawberry' },
];
const FOODS = ['🍎', '🍌', '🥕', '🍓', '🧀', '🍉', '🍪', '🍇', '🥦', '🍯', '🐟', '🦴', '🎋', '🍐'];

/* ═══════════════════ 11. Picture puzzle — 2, 3, 4, then 6 pieces ═══════════════════ */
const PUZZLES = [
  { ch: '🐶', v: 'dog', name: 'Doggy', bg: ['#ff9f43', '#ff5d73'] }, { ch: '🐱', v: 'cat', name: 'Kitty', bg: ['#9b5de5', '#f15bb5'] },
  { ch: '🐮', v: 'cow', name: 'Cow', bg: ['#3cc56b', '#00b4d8'] }, { ch: '🦁', v: 'lion', name: 'Lion', bg: ['#ffbe0b', '#fb5607'] },
  { ch: '🐸', v: 'frog', name: 'Frog', bg: ['#06d6a0', '#118ab2'] }, { ch: '🐷', v: 'pig', name: 'Pig', bg: ['#ff6fb5', '#ff4d5e'] },
  { ch: '🐘', v: 'elephant', name: 'Elephant', bg: ['#3d8bff', '#9b5de5'] }, { ch: '🐰', v: 'bunny', name: 'Bunny', bg: ['#ff9a8b', '#ff6a88'] },
  { ch: '🐵', v: 'monkey', name: 'Monkey', bg: ['#ffd23f', '#ff9a2e'] }, { ch: '🦆', v: 'duck', name: 'Duck', bg: ['#00c2d1', '#3cc56b'] },
];
const PUZZLE_GRIDS = [[2, 1], [3, 1], [2, 2], [3, 2]];
function Puzzle(env) {
  env.root.className = 'screen game puzzle';
  addScene(env, 'meadow');
  const hud = makeHud(env, 2);
  const frame = el('div', 'pframe', env.root);
  const ghost = el('canvas', 'pghost', frame);
  const full = el('canvas', 'pfull', frame);
  const fm = env.mover(full, { o: 0 });
  let level = 1, pi = 0, pieces = [], P = 300, fx = 0, fy = 0, cols = 2, rows = 1, pic = null, busy = false;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const render = (p, size) => {
    const cv = document.createElement('canvas'); const d = dpr();
    cv.width = cv.height = Math.round(size * d);
    const c = cv.getContext('2d'); c.scale(d, d);
    const g = c.createLinearGradient(0, 0, size, size); g.addColorStop(0, p.bg[0]); g.addColorStop(1, p.bg[1]);
    c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(0, 0, size, size, size * 0.08) : c.rect(0, 0, size, size); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(((i * 137) % 100) / 100 * size, ((i * 71) % 100) / 100 * size, size * (0.04 + (i % 3) * 0.02), 0, 6.283); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size * 0.72}px ${EMOJI_FONT}`;
    c.fillText(p.ch, size / 2, size * 0.54);
    return cv;
  };
  const geo = () => {
    const W = env.root.clientWidth, H = env.root.clientHeight, portrait = H > W;
    P = Math.min(portrait ? W * 0.66 : H * 0.6, portrait ? H * 0.4 : W * 0.38, 440);
    fx = portrait ? (W - P) / 2 : W * 0.08; fy = portrait ? Math.max(90, H * 0.1) : (H - P) / 2 + 20;
    return { W, H, portrait };
  };
  const scatterSpots = (n) => {
    const { W, H, portrait } = geo();
    const pw = P / cols, ph = P / rows, spots = [];
    // pieces sit in their own grid (same shape as the puzzle) in the free area, spread out a little
    const ax = portrait ? 0 : fx + P + 24, ay = portrait ? fy + P + 24 : 70;
    const aw = portrait ? W : W - ax - 12, ah = portrait ? H - ay - 12 : H - ay - 12;
    for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
      const x = ax + aw * (cI + 0.5) / cols - pw / 2, y = ay + ah * (r + 0.5) / rows - ph / 2;
      spots.push({ x: clamp(x + rand(-12, 12), 6, W - pw - 6), y: clamp(y + rand(-12, 12), 60, H - ph - 6) });
    }
    return shuffle(spots);
  };
  const layout = () => {
    geo();
    Object.assign(frame.style, { left: fx + 'px', top: fy + 'px', width: P + 'px', height: P + 'px' });
    if (!pic) return;
    const d = dpr();
    for (const cv of [ghost, full]) { cv.width = cv.height = Math.round(P * d); cv.style.width = cv.style.height = P + 'px'; }
    const src = render(pic, P);
    const gc = ghost.getContext('2d'); gc.clearRect(0, 0, ghost.width, ghost.height); gc.globalAlpha = 0.22; gc.filter = 'grayscale(1)'; gc.drawImage(src, 0, 0);
    gc.globalAlpha = 1; gc.filter = 'none'; gc.strokeStyle = 'rgba(255,255,255,0.9)'; gc.lineWidth = 3 * d; gc.setLineDash([10 * d, 8 * d]);
    for (let i = 1; i < cols; i++) { gc.beginPath(); gc.moveTo(ghost.width * i / cols, 0); gc.lineTo(ghost.width * i / cols, ghost.height); gc.stroke(); }
    for (let j = 1; j < rows; j++) { gc.beginPath(); gc.moveTo(0, ghost.height * j / rows); gc.lineTo(ghost.width, ghost.height * j / rows); gc.stroke(); }
    full.getContext('2d').drawImage(src, 0, 0);
    const spots = scatterSpots(pieces.length);
    const pw = P / cols, ph = P / rows;
    pieces.forEach((pc, k) => {
      pc.cv.width = Math.round(pw * d); pc.cv.height = Math.round(ph * d);
      pc.cv.style.width = pw + 'px'; pc.cv.style.height = ph + 'px';
      const c = pc.cv.getContext('2d');
      c.drawImage(src, pc.c * pw * d, pc.r * ph * d, pw * d, ph * d, 0, 0, pw * d, ph * d);
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 5 * d; c.strokeRect(0, 0, pc.cv.width, pc.cv.height);
      pc.target = { x: fx + pc.c * pw, y: fy + pc.r * ph };
      pc.home = spots[k];
      if (pc.placed) { pc.m.x.snap(pc.target.x); pc.m.y.snap(pc.target.y); }
      else if (!pc.dragging) { pc.m.x.snap(pc.home.x); pc.m.y.snap(pc.home.y); }
      pc.m.apply();
    });
  };
  const build = () => {
    pieces.forEach((pc) => pc.cv.remove());
    [cols, rows] = PUZZLE_GRIDS[Math.min(level - 1, PUZZLE_GRIDS.length - 1)];
    pic = PUZZLES[pi % PUZZLES.length]; pi++;
    fm.o.snap(0); fm.s.snap(1); fm.apply();
    pieces = [];
    for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
      const cv = el('canvas', 'piece', env.root);
      pieces.push({ cv, r, c: cI, m: env.mover(cv, { s: 0 }), placed: false, dragging: false, home: null, target: null });
    }
    hud.reset(pieces.length);
    layout();
    pieces.forEach((pc, i) => env.later(() => { pc.m.s.cfg(0.5, 0.45); pc.m.s.t = 1; pc.m.kick(); Snd.hop(); }, 120 * i));
    busy = false;
  };
  const snapR = () => Math.max(P / cols, P / rows) * 0.85;
  makeDrag(env, {
    find: (e) => { const pc = pieces.find((x) => x.cv === e.target); return pc && !pc.placed && !busy ? pc : null; },
    onStart: (pc, p, d) => { d.ox = p.x - pc.m.x.v; d.oy = p.y - pc.m.y.v; pc.cv.classList.add('drag'); pc.m.s.cfg(0.6, 0.25); pc.m.s.t = 1.08; pc.m.kick(); Snd.blip(720, 0.12); },
    onMove: (pc, p, d) => {
      let tx = p.x - d.ox, ty = p.y - d.oy;
      const dist = Math.hypot(pc.target.x - tx, pc.target.y - ty), R = snapR();
      if (dist < R) { const pull = (1 - dist / R) * 0.45; tx += (pc.target.x - tx) * pull; ty += (pc.target.y - ty) * pull; }
      pc.m.x.snap(tx); pc.m.y.snap(ty); pc.m.apply();
    },
    onEnd: (pc, { tap, vx, vy }) => {
      pc.cv.classList.remove('drag');
      if (tap) { pc.m.jump(30); pc.m.wiggle(6); Snd.hop(); pc.m.s.cfg(0.6, 0.3); pc.m.s.t = 1; pc.m.kick(); frame.classList.add('glow'); setTimeout(() => frame.classList.remove('glow'), 800); return; }
      const near = Math.min(Math.hypot(pc.target.x - pc.m.x.v, pc.target.y - pc.m.y.v), Math.hypot(pc.target.x - pc.m.x.v - project(vx), pc.target.y - pc.m.y.v - project(vy)));
      const pcx = pc.m.x.v + P / cols / 2, pcy = pc.m.y.v + P / rows / 2;
      const overFrame = pcx > fx - 40 && pcx < fx + P + 40 && pcy > fy - 40 && pcy < fy + P + 40; // anywhere on the frame counts
      pc.m.s.cfg(0.6, 0.3); pc.m.s.t = 1;
      if (near < snapR() || overFrame) {
        pc.placed = true; pc.cv.classList.add('in');
        pc.m.x.cfg(0.85, 0.32); pc.m.y.cfg(0.85, 0.32); pc.m.x.t = pc.target.x; pc.m.y.t = pc.target.y; pc.m.x.vel = vx * 0.4; pc.m.y.vel = vy * 0.4; pc.m.kick();
        Snd.thunk(); setTimeout(() => Snd.bell(mtof(pentaMidi(hud.count + 5, 60)), 0.18), 90);
        hud.add(pick(Object.values(COLORS)));
        if (pieces.every((x) => x.placed)) {
          busy = true;
          env.later(() => {
            fm.o.cfg(1, 0.3); fm.o.t = 1; fm.kick();
            pieces.forEach((x) => { x.m.o.t = 0; x.m.kick(); });
            fm.s.cfg(0.4, 0.5); fm.s.vel += 6; fm.wiggle(10); fm.kick();
            Say.say(pic.name + '!', { rate: 0.95 }); setTimeout(() => speak(pic.v), 700);
          }, 450);
          env.later(() => celebrate(env, { then: () => { level = hud.levelUp(); build(); Say.say(pieces.length > 2 ? 'More pieces!' : 'Another one!', { delay: 200 }); } }), 1800);
        }
      } else { pc.m.x.cfg(0.7, 0.45); pc.m.y.cfg(0.7, 0.45); pc.m.x.t = pc.home.x; pc.m.y.t = pc.home.y; pc.m.x.vel = vx; pc.m.y.vel = vy; pc.m.kick(); }
    },
  });
  env.on(frame, 'pointerdown', () => { if (busy && pic) { fm.wiggle(10); fm.pulse(0.2); speak(pic.v); } });
  env.on(window, 'resize', () => requestAnimationFrame(layout));
  build();
  Say.say("Let's make a picture!", { delay: 200 });
  makeHint(env, () => { const pc = pieces.find((x) => !x.placed && !x.dragging); return pc && { x: pc.m.x.v + P / cols / 2, y: pc.m.y.v + P / rows / 2 + 20 }; });
}

/* ═══════════════════ 12. Colour balloons — name the colours, then find one colour ═══════════════════ */
const BALLOON_COLS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
function Balloons(env) {
  env.root.className = 'screen game';
  addScene(env, 'sky');
  const S = makeCanvas(env), c = S.c;
  const hud = makeHud(env, 8);
  const want = el('div', 'want', env.root);
  const wm = env.mover(want, { s: 0 });
  let level = 1, target = null, busy = false, acc = 0;
  const balloons = [], bits = [];
  const speed = () => Math.min(2.2, 1 + 0.15 * (level - 1));
  const setTarget = () => {
    target = level >= 2 ? pick(BALLOON_COLS) : null;
    if (target) {
      want.innerHTML = `<svg viewBox="0 0 60 80"><path d="M30 4 C48 4 56 20 56 32 C56 50 40 62 30 64 C20 62 4 50 4 32 C4 20 12 4 30 4Z" fill="${COLORS[target]}"/><ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity="0.45"/><path d="M27 64 L33 64 L30 70Z" fill="${COLORS[target]}"/></svg>`;
      wm.s.cfg(0.5, 0.45); wm.s.t = 1; wm.kick();
      Say.say(`Pop the ${target} balloons!`, { delay: 300 });
    } else { wm.s.t = 0; wm.kick(); }
  };
  const spawn = () => {
    const col = target && Math.random() < 0.45 ? target : pick(BALLOON_COLS);
    const r = clamp(Math.min(S.w, S.h) * 0.075, 46, 80);
    balloons.push({ x: rand(r, S.w - r), y: S.h + r * 2, r, col, ph: rand(0, 6.28), vy: rand(55, 85) * speed(), sway: rand(10, 24) });
  };
  for (let i = 0; i < 6; i++) { spawn(); balloons[i].y = rand(S.h * 0.3, S.h); }
  const popAt = (x, y) => {
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i];
      if (Math.hypot((b.drawX ?? b.x) - x, b.y - y) > b.r * 1.25 + 24) continue;
      balloons.splice(i, 1);
      Snd.balloon();
      for (let k = 0; k < 14; k++) { const a = rand(0, 6.283), sp = rand(100, 280); bits.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, col: COLORS[b.col], w: rand(8, 16) }); }
      const name = b.col[0].toUpperCase() + b.col.slice(1);
      if (busy) return true;
      if (!target || b.col === target) {
        hud.add(COLORS[b.col]);
        bigNumber(env, hud.count, b.x, b.y, COLORS[b.col]);
        Say.say(target ? [name + '!', NUM_WORDS[hud.count] + '!'] : name + '!');
        if (hud.full) {
          busy = true;
          env.later(() => celebrate(env, { then: () => { level = hud.levelUp(); hud.reset(8); busy = false; setTarget(); } }), 400);
        }
      } else Say.say(name + '!', { rate: 1, polite: true });
      return true;
    }
    return false;
  };
  env.on(env.root, 'pointerdown', (e) => { const p = pos(env, e); if (!popAt(p.x, p.y)) { Snd.blip(rand(500, 700), 0.08); } });
  setTarget();
  if (!target) Say.say('Pop the balloons!', { delay: 200 });
  env.tick((dt, t) => {
    acc += dt;
    if (acc > Math.max(0.45, 1.0 - 0.06 * level) && balloons.length < 10 + level) { acc = 0; spawn(); }
    c.clearRect(0, 0, S.w, S.h);
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i];
      b.y -= b.vy * dt; const x = b.x + Math.sin(t * 1.1 + b.ph) * b.sway;
      if (b.y < -b.r * 3) { balloons.splice(i, 1); continue; }
      c.strokeStyle = 'rgba(80,60,90,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, b.y + b.r * 1.15);
      c.bezierCurveTo(x + 12, b.y + b.r * 1.6, x - 12, b.y + b.r * 2.0, x + 4, b.y + b.r * 2.5); c.stroke();
      const spr = balloonSprite(COLORS[b.col]), k = b.r / 60;
      c.drawImage(spr, x - (spr.width / 2) * k, b.y - (60 * 1.18 + 6) * k, spr.width * k, spr.height * k);
      if (target && b.col === target && !reduced()) { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, b.y, b.r + 6 + Math.sin(t * 6) * 3, b.r * 1.18 + 6 + Math.sin(t * 6) * 3, 0, 0, 6.283); c.stroke(); }
      b.drawX = x;
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]; p.life -= dt; if (p.life <= 0) { bits.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt;
      c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.col; c.fillRect(p.x, p.y, p.w, p.w * 0.6); c.globalAlpha = 1;
    }
  });
  makeHint(env, () => { const b = balloons.find((x) => (!target || x.col === target) && x.y > 120 && x.y < S.h - 60); return b && { x: b.drawX || b.x, y: b.y + 20 }; }, 7000);
}
