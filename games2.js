/* Zoey's Games — sea, shapes, fireworks, feed, puzzle, balloons. */
'use strict';

/* ═══════════════════ 7. Under the sea — new friends swim in as you play ═══════════════════ */
const SEA_FRIENDS = [
  ['🐠', 'Fish'], ['🐢', 'Turtle'], ['🐟', 'Fish'], ['🐡', 'Puffer fish'],
  ['🐙', 'Octopus'], ['🐬', 'Dolphin'], ['🐳', 'Whale'], ['🦭', 'Seal'],
  ['🐢', 'Turtle'], ['🦈', 'Shark'], ['🐠', 'Fish'], ['🦑', 'Squid'],
];
function Sea(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const hud = makeHud(env, 10);
  let level = 1, busy = false;
  const unit = () => clamp(Math.min(S.w, S.h) * 0.13, 70, 150);
  const fish = [];
  const addFriend = ([ch, name], fromEdge) => {
    const big = ch === '🐳' ? 1.5 : ch === '🐢' || ch === '🦈' ? 1.2 : 1;
    const dir = Math.random() < 0.5 ? -1 : 1;
    fish.push({ ch, name, x: fromEdge ? (dir > 0 ? -150 : S.w + 150) : rand(0, S.w), y: rand(0.16, 0.72), size: big, dir, speed: rand(40, 80) * (ch === '🐢' ? 0.6 : 1), ph: rand(0, 6.28), boost: 0, spin: new Spring(0, 0.6, 0.5), sc: new Spring(1, 0.4, 0.4) });
  };
  SEA_FRIENDS.slice(0, 4).forEach((f) => addFriend(f, false));
  const crab = { ch: '🦀', name: 'Crab', x: S.w * 0.3, dir: 1, spin: new Spring(0, 0.6, 0.5), sc: new Spring(1, 0.4, 0.4), hop: new Spring(0, 0.5, 0.45) };
  const bubbles = [], ripples = [];
  const weeds = Array.from({ length: 8 }, (_, i) => ({ x: (i + 0.5) / 8, h: rand(0.12, 0.26), ph: rand(0, 6.28), col: pick(['#2f9e44', '#40c057', '#37b24d', '#66a80f']) }));
  const shells = Array.from({ length: 6 }, () => ({ x: Math.random(), ch: pick(['🐚', '⭐', '🪸']) }));
  const addBubbles = (x, y, n) => { for (let i = 0; i < n && bubbles.length < 160; i++) bubbles.push({ x: x + rand(-20, 20), y: y + rand(-10, 10), r: rand(4, 12), vy: rand(60, 140), ph: rand(0, 6) }); };
  const fy = (f, t) => f.y * S.h + Math.sin(t * 1.2 + f.ph) * 14;
  let T = 0;
  const hitCreature = (x, y) => {
    const U = unit();
    let best = null, bd = Infinity;
    for (const f of fish) { const d = Math.hypot(f.x - x, fy(f, T) - y); if (d < U * f.size * 0.7 + 34 && d < bd) { best = f; bd = d; } }
    const cy = S.h - S.h * 0.07 - U * 0.35 + crab.hop.v;
    const dc = Math.hypot(crab.x - x, cy - y);
    if (dc < U * 0.7 + 34 && dc < bd) best = crab;
    return best;
  };
  const count = (f, x, y) => {
    if (busy) return;
    hud.add(pick(Object.values(COLORS)));
    Say.say(f.name + '!', { rate: 0.95 });
    if (hud.full) {
      busy = true;
      env.later(() => celebrate(env, {
        line: 'New friends are coming!',
        then: () => {
          level = hud.levelUp(); hud.reset(10); busy = false;
          const add = SEA_FRIENDS.slice(4 + (level - 2) * 2, 4 + (level - 1) * 2);
          (add.length ? add : [pick(SEA_FRIENDS)]).forEach((f) => addFriend(f, true));
          fish.forEach((f) => { f.speed *= 1.08; });
          if (fish.length > 14) fish.splice(0, fish.length - 14);
        },
      }), 400);
    }
  };
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e);
    const f = hitCreature(p.x, p.y);
    if (f) {
      if (!reduced()) { f.spin.t += (f.dir || 1) * 360; f.sc.vel += 9; }
      if (f === crab) { if (!reduced()) crab.hop.vel -= 900; crab.dir *= -1; Snd.hop(); }
      else { f.boost = 4; Snd.blub(); if (f.ch === '🐳') speak('whale'); if (f.ch === '🦭') speak('seal'); }
      addBubbles(p.x, p.y, 10);
      count(f, p.x, p.y);
    } else { ripples.push({ x: p.x, y: p.y, r: 10, life: 0.9 }); Snd.splash(); addBubbles(p.x, p.y, 6); }
  });
  Say.say('Tap the sea friends!', { delay: 200 });
  makeHint(env, () => { const f = fish[0]; return f && { x: f.x, y: fy(f, T) + 30 }; }, 7000);
  env.tick((dt, t) => {
    T = t; const U = unit();
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#7fdcff'); g.addColorStop(0.5, '#2aa5e0'); g.addColorStop(1, '#0e5fa3');
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    c.save(); c.globalAlpha = 0.08; c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { const x = ((i + 0.3) / 4) * S.w + Math.sin(t * 0.2 + i) * 30; c.beginPath(); c.moveTo(x - 30, 0); c.lineTo(x + 30, 0); c.lineTo(x + 140, S.h); c.lineTo(x + 40, S.h); c.fill(); }
    c.restore();
    const sandY = S.h * 0.93;
    c.fillStyle = '#f2d38b'; c.beginPath(); c.moveTo(0, sandY);
    for (let x = 0; x <= S.w; x += 40) c.lineTo(x, sandY + Math.sin(x * 0.01) * 10);
    c.lineTo(S.w, S.h); c.lineTo(0, S.h); c.fill();
    for (const s of shells) drawSprite(c, s.ch, 30, s.x * S.w, S.h * 0.965);
    c.lineCap = 'round';
    for (const w of weeds) {
      const x = w.x * S.w, top = S.h * (0.93 - w.h), sway = reduced() ? 0 : Math.sin(t * 0.9 + w.ph) * 26;
      c.strokeStyle = w.col; c.lineWidth = 16;
      c.beginPath(); c.moveTo(x, S.h * 0.95); c.quadraticCurveTo(x - sway, (top + S.h) / 2, x + sway, top); c.stroke();
    }
    for (const f of fish) {
      f.spin.step(dt); f.sc.step(dt);
      f.boost = Math.max(0, f.boost - dt * 3);
      f.x += f.dir * f.speed * (1 + f.boost) * dt;
      const m = U * f.size;
      if (f.x > S.w + m) { f.x = -m; f.y = rand(0.16, 0.72); }
      if (f.x < -m) { f.x = S.w + m; f.y = rand(0.16, 0.72); }
      c.save(); c.translate(f.x, fy(f, t)); c.rotate(f.spin.v * Math.PI / 180);
      c.scale(-f.dir * f.sc.v, f.sc.v);
      drawSprite(c, f.ch, m, 0, 0); c.restore();
    }
    crab.spin.step(dt); crab.sc.step(dt); crab.hop.step(dt);
    crab.x += crab.dir * 45 * dt;
    if (crab.x > S.w - U) crab.dir = -1; if (crab.x < U) crab.dir = 1;
    c.save(); c.translate(crab.x, S.h - S.h * 0.07 - U * 0.35 + crab.hop.v); c.rotate(crab.spin.v * Math.PI / 180); c.scale(crab.sc.v, crab.sc.v);
    drawSprite(c, crab.ch, U * 0.8, 0, 0); c.restore();
    if (Math.random() < dt * 2) addBubbles(rand(0, S.w), S.h * 0.95, 1);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2.5;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.y -= b.vy * dt; b.x += Math.sin(t * 3 + b.ph) * 20 * dt;
      if (b.y < -20) { bubbles.splice(i, 1); continue; }
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.283); c.stroke();
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.life -= dt; r.r += 240 * dt;
      if (r.life <= 0) { ripples.splice(i, 1); continue; }
      c.strokeStyle = `rgba(255,255,255,${r.life * 0.8})`; c.lineWidth = 5;
      c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke();
      c.beginPath(); c.arc(r.x, r.y, r.r * 0.6, 0, 6.283); c.stroke();
    }
  });
}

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
function Shapes(env) {
  env.root.className = 'screen game shapes';
  addScene(env, 'sky');
  const board = el('div', 'board', env.root);
  const hud = makeHud(env, 2);
  let level = 1, size = 100, items = [], holes = [], homes = [], order = [], busy = false;
  const snapR = () => Math.max(size * 1.4, Math.min(env.root.clientWidth, env.root.clientHeight) * 0.22);
  const ids = () => {
    if (level - 1 < SHAPE_LEVELS.length) return SHAPE_LEVELS[level - 1];
    return shuffle(SHAPE_POOL).slice(0, 6).map((s) => s.id);
  };
  const layout = () => {
    const W = env.root.clientWidth, H = env.root.clientHeight, n = items.length;
    const portrait = H > W;
    const perRow = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2;
    size = Math.min(W / (perRow * 1.6 + 0.6), (H * 0.4) / (rows * 1.35 + 0.3), portrait ? 190 : 210);
    const bw = Math.min(W * 0.9, perRow * size * 1.6 + size * 0.6), bh = rows * size * 1.35 + size * 0.35;
    const bx = (W - bw) / 2, by = Math.max(86, H * 0.11);
    Object.assign(board.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    holes = items.map((_, k) => {
      const r = rows === 1 ? 0 : Math.floor(k / perRow), cIdx = rows === 1 ? k : k % perRow;
      const inRow = rows === 1 ? n : (r === 0 ? perRow : n - perRow);
      return { x: bx + bw * (cIdx + 0.5) / inRow, y: by + size * 0.2 + size * 1.35 * (r + 0.5) };
    });
    const top = by + bh + size * 0.2, avail = H - top;
    const hr = n <= 3 ? 1 : 2, perH = Math.ceil(n / hr);
    homes = Array.from({ length: n }, (_, k) => {
      const r = Math.floor(k / perH), cIdx = k % perH, inRow = r === 0 ? perH : n - perH;
      return { x: W * (cIdx + 0.5) / inRow, y: top + avail * (hr === 1 ? 0.5 : (r + 0.5) / 2) };
    });
    for (const it of items) {
      for (const node of [it.hole, it.node]) { node.style.width = size + 'px'; node.style.height = size + 'px'; }
      const hp = holes[it.k];
      it.hm.x.snap(hp.x - size / 2); it.hm.y.snap(hp.y - size / 2); it.hm.s.snap(1.08); it.hm.apply();
      const tp = it.placed ? hp : homes[order.indexOf(it.k)];
      if (!it.dragging) { it.m.x.snap(tp.x - size / 2); it.m.y.snap(tp.y - size / 2); it.m.apply(); }
    }
  };
  const build = () => {
    items.forEach((it) => { it.hole.remove(); it.node.remove(); });
    const list = ids().map((id) => SHAPE_POOL.find((s) => s.id === id));
    const holeOrder = shuffle(list.map((_, i) => i));
    items = list.map((sh, k) => {
      const hole = el('div', 'hole', env.root);
      hole.innerHTML = `<svg viewBox="0 0 100 100"><g class="glow" fill="none" stroke="#fff" stroke-width="12">${sh.svg}</g><g fill="rgba(70,35,10,0.5)" stroke="rgba(70,35,10,0.5)">${sh.svg}</g></svg>`;
      const node = el('div', 'shape', env.root);
      node.innerHTML = `<svg viewBox="0 0 100 100"><g transform="translate(0 5)" fill="rgba(0,0,0,0.16)" stroke="rgba(0,0,0,0.16)">${sh.svg}</g><g fill="${sh.col}" stroke="${sh.col}">${sh.svg}</g><g fill="rgba(255,255,255,0.28)" stroke="none" transform="translate(50 50) scale(0.42) translate(-64 -70)">${sh.svg}</g>${FACE}</svg>`;
      node.querySelector('.eyes').style.animationDelay = `-${rand(0, 4).toFixed(1)}s`;
      const it = { sh, k: holeOrder[k], hole, node, m: env.mover(node, { s: 0 }), hm: env.mover(hole), placed: false, dragging: false, note: mtof([67, 72, 76, 79, 84, 88][k % 6]) };
      return it;
    });
    // holes are laid out by it.k; shapes get shuffled home slots
    order = shuffle(items.map((it) => it.k));
    hud.reset(items.length);
    layout();
    items.forEach((it, i) => env.later(() => { it.m.s.cfg(0.5, 0.45); it.m.s.t = 1; it.m.kick(); Snd.hop(); }, 120 * i + 100));
  };
  env.on(window, 'resize', () => requestAnimationFrame(layout));
  const sendHome = (it, vx = 0, vy = 0) => {
    const hp = homes[order.indexOf(it.k)];
    it.m.x.cfg(0.75, 0.45); it.m.y.cfg(0.75, 0.45);
    it.m.x.t = hp.x - size / 2; it.m.y.t = hp.y - size / 2; it.m.x.vel = vx; it.m.y.vel = vy;
    it.m.s.cfg(0.6, 0.35); it.m.s.t = 1; it.m.kick();
  };
  const place = (it, vx, vy) => {
    const hp = holes[it.k];
    it.placed = true; it.node.classList.add('in');
    it.m.x.cfg(0.8, 0.35); it.m.y.cfg(0.8, 0.35);
    it.m.x.t = hp.x - size / 2; it.m.y.t = hp.y - size / 2; it.m.x.vel = vx * 0.5; it.m.y.vel = vy * 0.5;
    it.m.s.cfg(0.5, 0.4); it.m.s.t = 0.96; it.m.r.cfg(1, 0.4); it.m.r.t = 0; it.m.kick();
    it.hole.classList.remove('near');
    Snd.thunk(); setTimeout(() => Snd.bell(it.note, 0.2), 90);
    Say.say(it.sh.cname + ' ' + it.sh.name.toLowerCase() + '!', { rate: 0.95 });
    burst(env.root, hp.x, hp.y, ['✨', '⭐', '💖'], 6);
    hud.add(it.sh.col);
    if (items.every((x) => x.placed)) {
      busy = true;
      items.forEach((x, i) => env.later(() => { x.m.jump(40); x.m.wiggle(10); }, 500 + i * 90));
      env.later(() => celebrate(env, {
        then: () => {
          level = hud.levelUp(); busy = false;
          items.forEach((x, i) => env.later(() => { x.m.s.cfg(1, 0.3); x.m.s.t = 0; x.m.kick(); }, i * 60));
          env.later(() => { build(); Say.say(items.length > 2 ? 'More shapes!' : 'Again!', { delay: 100 }); }, 500);
        },
      }), 900);
    }
  };
  makeDrag(env, {
    find: (e) => { const n = e.target.closest('.shape'); const it = n && items.find((x) => x.node === n); return it && !it.placed && !busy ? it : null; },
    onStart: (it, p, d) => {
      d.ox = p.x - it.m.x.v; d.oy = p.y - it.m.y.v;
      it.node.classList.add('drag');
      it.m.x.snap(it.m.x.v); it.m.y.snap(it.m.y.v);
      it.m.s.cfg(0.6, 0.25); it.m.s.t = 1.14; it.m.kick();
      Snd.blip(it.note, 0.14);
      Say.say(it.sh.name + '!', { polite: true });
      it.hole.classList.add('near');
    },
    onMove: (it, p, d) => {
      const W = env.root.clientWidth, H = env.root.clientHeight;
      let tx = clamp(p.x - d.ox, -size * 0.2, W - size * 0.8), ty = clamp(p.y - d.oy, -size * 0.2, H - size * 0.8);
      const hp = holes[it.k], cx = tx + size / 2, cy = ty + size / 2;
      const dist = Math.hypot(hp.x - cx, hp.y - cy), R = snapR();
      if (dist < R) { const pull = (1 - dist / R) * 0.5; tx += (hp.x - cx) * pull; ty += (hp.y - cy) * pull; }
      it.m.x.snap(tx); it.m.y.snap(ty); it.m.apply();
    },
    onEnd: (it, { vx, vy, tap }) => {
      it.node.classList.remove('drag');
      if (tap) {
        it.m.jump(36); it.m.wiggle(8); Snd.hop(); it.hm.pulse(0.25);
        setTimeout(() => it.hole.classList.remove('near'), 900);
        it.m.s.cfg(0.6, 0.35); it.m.s.t = 1; it.m.kick();
        return;
      }
      const hp = holes[it.k], cx = it.m.x.v + size / 2, cy = it.m.y.v + size / 2;
      const near = Math.min(Math.hypot(hp.x - cx, hp.y - cy), Math.hypot(hp.x - cx - project(vx), hp.y - cy - project(vy)));
      if (near < snapR()) place(it, vx, vy); else { it.hole.classList.remove('near'); sendHome(it, vx, vy); }
    },
  });
  build();
  Say.say('Put the shapes in their homes!', { delay: 200 });
  makeHint(env, () => { const it = items.find((x) => !x.placed && !x.dragging); return it && { x: it.m.x.v + size / 2, y: it.m.y.v + size * 0.7 }; });
}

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
    let n = reduced() ? 36 : 84;
    if (parts.length > 1100) n = 24;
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
  env.tick((dt, t) => {
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#0b0a2a'); g.addColorStop(1, '#2b1d5c');
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    for (const s of stars) { c.globalAlpha = reduced() ? 0.7 : 0.45 + 0.4 * Math.sin(t * 1.5 + s.ph); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x * S.w, s.y * S.h, s.r, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(S.w * 0.86, S.h * 0.16, 38, 0, 6.283); c.fill();
    c.fillStyle = '#16113a'; c.beginPath(); c.arc(S.w * 0.86 + 16, S.h * 0.16 - 10, 36, 0, 6.283); c.fill();
    c.fillStyle = '#160f35'; c.beginPath(); c.moveTo(0, S.h);
    for (let x = 0; x <= S.w; x += 30) c.lineTo(x, S.h * 0.9 - Math.sin(x * 0.006) * S.h * 0.04 - Math.sin(x * 0.017) * 12);
    c.lineTo(S.w, S.h); c.fill();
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
function Feed(env) {
  env.root.className = 'screen game feed';
  addScene(env, 'picnic');
  const blanket = el('div', 'blanket', env.root);
  const hud = makeHud(env, 4);
  const critterWrap = el('div', 'critter', env.root);
  const shadow = el('div', 'shadow', critterWrap);
  const critter = el('div', 'cface', critterWrap);
  const bubble = el('div', 'thought', env.root);
  const cm = env.mover(critter, { s: 0 }), bbm = env.mover(bubble, { s: 0 });
  void shadow;
  let level = 1, idx = 0, eater = null, plate = [], busy = false, misses = 0;
  const wantFav = () => level >= 2;
  const geo = () => {
    const W = env.root.clientWidth, H = env.root.clientHeight, portrait = H > W;
    const cs = Math.min(portrait ? W * 0.5 : H * 0.42, 340);
    const cx = portrait ? W * 0.5 : W * 0.68, cy = portrait ? H * 0.36 : H * 0.48;
    const fs = Math.min(portrait ? W / 6 : H / 6.5, 130);
    return { W, H, portrait, cs, cx, cy, fs };
  };
  const layout = () => {
    const g = geo();
    Object.assign(critterWrap.style, { left: (g.cx - g.cs / 2) + 'px', top: (g.cy - g.cs / 2) + 'px', width: g.cs + 'px', height: g.cs + 'px' });
    critter.style.fontSize = (g.cs * 0.82) + 'px';
    Object.assign(bubble.style, { left: (g.cx + g.cs * 0.28) + 'px', top: (g.cy - g.cs * 0.78) + 'px', fontSize: (g.cs * 0.2) + 'px' });
    const bw = g.portrait ? g.W * 0.92 : g.W * 0.42, bh = g.portrait ? g.fs * 2.6 : g.H * 0.62;
    const bx = g.portrait ? (g.W - bw) / 2 : g.W * 0.05, by = g.portrait ? g.H * 0.64 : (g.H - bh) / 2 + g.H * 0.06;
    Object.assign(blanket.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    const cols = g.portrait ? 3 : 2, rows = Math.ceil(plate.length / cols);
    plate.forEach((f, k) => {
      const r = Math.floor(k / cols), cIdx = k % cols;
      f.home = { x: bx + bw * (cIdx + 0.5) / cols, y: by + bh * (r + 0.5) / rows };
      f.node.style.fontSize = g.fs * 0.8 + 'px';
      f.node.style.width = f.node.style.height = g.fs + 'px';
      if (!f.dragging && !f.flying) { f.m.x.snap(f.home.x - g.fs / 2); f.m.y.snap(f.home.y - g.fs / 2); f.m.apply(); }
    });
  };
  const mouth = () => { const g = geo(); return { x: g.cx, y: g.cy + g.cs * 0.12 }; };
  const newFood = (k, fav) => {
    const ch = fav ? eater.fav : pick(FOODS.filter((x) => x !== eater.fav));
    const node = el('div', 'food', env.root, ch);
    const f = { ch, node, m: env.mover(node, { s: 0 }), k, dragging: false, flying: false, home: { x: 0, y: 0 } };
    return f;
  };
  const fillPlate = () => {
    plate.forEach((f) => f.node.remove());
    const n = 6;
    const favAt = new Set(shuffle([0, 1, 2, 3, 4, 5]).slice(0, wantFav() ? 2 : 1));
    plate = Array.from({ length: n }, (_, k) => newFood(k, favAt.has(k)));
    layout();
    plate.forEach((f, i) => env.later(() => { f.m.s.cfg(0.5, 0.45); f.m.s.t = 1; f.m.kick(); }, 60 * i));
  };
  const nextEater = () => {
    eater = EATERS[idx % EATERS.length]; idx++;
    critter.textContent = eater.ch; misses = 0;
    hud.reset(wantFav() ? 3 : 4);
    cm.s.snap(0); cm.y.snap(-200); cm.apply();
    cm.s.cfg(0.5, 0.5); cm.y.cfg(0.55, 0.5); cm.s.t = 1; cm.y.t = 0; cm.kick();
    bubble.textContent = eater.fav;
    bbm.s.cfg(0.5, 0.45); bbm.s.t = wantFav() ? 1 : 0; bbm.kick();
    fillPlate();
    setTimeout(() => speak(eater.v), 300);
    Say.say(wantFav() ? `${eater.name} wants ${eater.food}!` : `${eater.name} is hungry!`, { delay: 700 });
    busy = false;
  };
  const replaceFood = (f) => {
    f.node.remove();
    const stillFav = plate.some((x) => x !== f && x.ch === eater.fav);
    const nf = newFood(f.k, wantFav() && !stillFav ? true : Math.random() < 0.3);
    plate[plate.indexOf(f)] = nf; layout();
    nf.m.s.cfg(0.5, 0.45); nf.m.s.t = 1; nf.m.kick();
  };
  const eat = (f) => {
    const ok = !wantFav() || f.ch === eater.fav || misses >= 2;
    const g = geo(), mo = mouth();
    f.flying = true;
    f.m.x.cfg(0.85, 0.32); f.m.y.cfg(0.85, 0.32);
    f.m.x.t = mo.x - g.fs / 2; f.m.y.t = mo.y - g.fs / 2; f.m.kick();
    if (!ok) {
      misses++;
      env.later(() => {
        cm.r.cfg(0.3, 0.3); cm.r.vel += 500; cm.kick(); Snd.hmm();
        Say.say(pick(['No thank you!', 'Hmm, no!', `I want ${eater.food}!`]), { rate: 0.95 });
        f.flying = false; f.m.x.cfg(0.7, 0.45); f.m.y.cfg(0.7, 0.45); f.m.x.t = f.home.x - g.fs / 2; f.m.y.t = f.home.y - g.fs / 2; f.m.kick();
        const fav = plate.find((x) => x.ch === eater.fav); if (fav) { fav.m.jump(40); fav.m.wiggle(10); }
      }, 260);
      return;
    }
    env.later(() => {
      f.m.s.cfg(1, 0.2); f.m.s.t = 0; f.m.kick();
      cm.squash(0.5); cm.pulse(0.2); Snd.munch();
      Say.say(pick(['Yum!', 'Yummy!', 'Mmm, yum yum!', 'Delicious!']), { rate: 0.95, pitch: 1.25 });
      burst(env.root, mo.x, mo.y, ['💖', '✨', '😋'], 5, 140);
      env.later(() => replaceFood(f), 350);
      if (hud.add(pick(Object.values(COLORS)))) {
        busy = true;
        env.later(() => {
          cm.jump(60); cm.wiggle(14); speak(eater.v);
          celebrate(env, {
            line: pick(['All full! Thank you!', 'Tummy is full! Yay!']),
            then: () => {
              level = hud.levelUp();
              cm.x.cfg(1, 0.5); cm.x.t = 900; cm.kick(); bbm.s.t = 0; bbm.kick();
              env.later(() => { cm.x.snap(0); nextEater(); }, 600);
            },
          });
        }, 600);
      }
    }, 280);
  };
  makeDrag(env, {
    find: (e) => { const n = e.target.closest('.food'); const f = n && plate.find((x) => x.node === n); return f && !f.flying && !busy ? f : null; },
    onStart: (f, p, d) => { d.ox = p.x - f.m.x.v; d.oy = p.y - f.m.y.v; f.m.s.cfg(0.6, 0.25); f.m.s.t = 1.2; f.m.kick(); Snd.blip(700, 0.12); f.node.classList.add('drag'); },
    onMove: (f, p, d) => { f.m.x.snap(p.x - d.ox); f.m.y.snap(p.y - d.oy); f.m.apply(); },
    onEnd: (f, { tap, vx, vy }) => {
      f.node.classList.remove('drag'); f.m.s.cfg(0.6, 0.3); f.m.s.t = 1; f.m.kick();
      const g = geo(), mo = mouth();
      const cx = f.m.x.v + g.fs / 2, cy = f.m.y.v + g.fs / 2;
      const near = Math.min(Math.hypot(mo.x - cx, mo.y - cy), Math.hypot(mo.x - cx - project(vx), mo.y - cy - project(vy)));
      if (tap || near < g.cs * 0.75) eat(f); // a tap feeds it too — very forgiving
      else { f.m.x.cfg(0.7, 0.45); f.m.y.cfg(0.7, 0.45); f.m.x.t = f.home.x - g.fs / 2; f.m.y.t = f.home.y - g.fs / 2; f.m.x.vel = vx; f.m.y.vel = vy; f.m.kick(); }
    },
  });
  env.on(critterWrap, 'pointerdown', () => { cm.wiggle(10); cm.squash(0.3); speak(eater.v); });
  env.on(window, 'resize', () => requestAnimationFrame(layout));
  layout(); nextEater();
  makeHint(env, () => { const f = plate.find((x) => (!wantFav() || x.ch === eater.fav) && !x.flying); return f && { x: f.home.x, y: f.home.y + 30 }; });
}

/* ═══════════════════ 11. Picture puzzle — 2, 3, 4, then 6 pieces ═══════════════════ */
const PUZZLES = [
  { ch: '🐶', v: 'dog', name: 'Doggy', bg: ['#ffd6a5', '#ffb4a2'] }, { ch: '🐱', v: 'cat', name: 'Kitty', bg: ['#cdb4ff', '#ffc8dd'] },
  { ch: '🐮', v: 'cow', name: 'Cow', bg: ['#b9fbc0', '#98f5e1'] }, { ch: '🦁', v: 'lion', name: 'Lion', bg: ['#ffe066', '#ffb703'] },
  { ch: '🐸', v: 'frog', name: 'Frog', bg: ['#a0e7e5', '#b4f8c8'] }, { ch: '🐷', v: 'pig', name: 'Pig', bg: ['#ffc8dd', '#ffafcc'] },
  { ch: '🐘', v: 'elephant', name: 'Elephant', bg: ['#bde0fe', '#a2d2ff'] }, { ch: '🐰', v: 'bunny', name: 'Bunny', bg: ['#fde4cf', '#f1c0e8'] },
  { ch: '🐵', v: 'monkey', name: 'Monkey', bg: ['#ffd6a5', '#fdffb6'] }, { ch: '🦆', v: 'duck', name: 'Duck', bg: ['#9bf6ff', '#caffbf'] },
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
      pc.m.s.cfg(0.6, 0.3); pc.m.s.t = 1;
      if (near < snapR()) {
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
        Say.say(target ? `${name}! ${NUM_WORDS[hud.count]}!` : name + '!', { rate: 1 });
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
      const g = c.createRadialGradient(x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, x, b.y, b.r * 1.2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, COLORS[b.col]); g.addColorStop(1, COLORS[b.col]);
      c.fillStyle = g; c.beginPath(); c.ellipse(x, b.y, b.r, b.r * 1.18, 0, 0, 6.283); c.fill();
      c.fillStyle = COLORS[b.col]; c.beginPath(); c.moveTo(x - 7, b.y + b.r * 1.22); c.lineTo(x + 7, b.y + b.r * 1.22); c.lineTo(x, b.y + b.r * 1.1); c.fill();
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
