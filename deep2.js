/* Zoey's Games — deep rebuilds, part 2: Feed, Shapes, Sea (each = several chapters). */
'use strict';

/* ═══════════════════ FEED — 5 chapters ═══════════════════ */
function feedStage(sub, { eaters, favOnly, onEat }) {
  addScene(sub, 'picnic');
  const blanket = el('div', 'blanket', sub.root);
  const cr = eaters.map((e) => {
    const wrap = el('div', 'critter', sub.root); el('div', 'shadow', wrap);
    const face = el('div', 'cface', wrap, e.ch);
    const th = el('div', 'thought', sub.root, e.fav);
    const m = sub.mover(face, { s: 0, y: -160 }), tm = sub.mover(th, { s: 0 });
    m.s.cfg(0.5, 0.5); m.y.cfg(0.55, 0.5); m.s.t = 1; m.y.t = 0; m.kick();
    if (favOnly) sub.later(() => { tm.s.cfg(0.5, 0.45); tm.s.t = 1; tm.kick(); }, 500);
    return { e, wrap, face, th, m, tm, x: 0, y: 0, cs: 200 };
  });
  let plate = [], fs = 100;
  const geo = () => {
    const W = sub.root.clientWidth, H = sub.root.clientHeight, portrait = H > W, n = cr.length;
    if (portrait) {
      const cell = W / n, cs = Math.min(cell * 0.85, H * 0.28, 300);
      cr.forEach((c, i) => { c.cs = cs; c.x = cell * (i + 0.5); c.y = H * 0.33; });
      fs = Math.min(W / 6, 130);
      return { W, H, bx: W * 0.04, by: H * 0.6, bw: W * 0.92, bh: fs * 2.6, cols: 3 };
    }
    const left = W * 0.42, cell = (W - left - W * 0.02) / n, cs = Math.min(cell * 0.92, H * 0.42, 330);
    cr.forEach((c, i) => { c.cs = cs; c.x = left + cell * (i + 0.5); c.y = H * 0.52; });
    fs = Math.min(H / 6.5, 130);
    return { W, H, bx: W * 0.04, by: H * 0.2, bw: W * 0.34, bh: H * 0.66, cols: 2 };
  };
  const layout = () => {
    const g = geo();
    for (const c of cr) {
      Object.assign(c.wrap.style, { left: (c.x - c.cs / 2) + 'px', top: (c.y - c.cs / 2) + 'px', width: c.cs + 'px', height: c.cs + 'px' });
      c.face.style.fontSize = (c.cs * 0.82) + 'px';
      Object.assign(c.th.style, { left: (c.x + c.cs * 0.22) + 'px', top: (c.y - c.cs * 0.8) + 'px', fontSize: (c.cs * 0.19) + 'px' });
    }
    Object.assign(blanket.style, { left: g.bx + 'px', top: g.by + 'px', width: g.bw + 'px', height: g.bh + 'px' });
    const rows = Math.ceil(plate.length / g.cols);
    plate.forEach((f, k) => {
      const r = Math.floor(k / g.cols), ci = k % g.cols;
      f.home = { x: g.bx + g.bw * (ci + 0.5) / g.cols, y: g.by + g.bh * (r + 0.5) / rows };
      f.node.style.fontSize = fs * 0.8 + 'px'; f.node.style.width = f.node.style.height = fs + 'px';
      if (!f.dragging && !f.flying) { f.m.x.snap(f.home.x - fs / 2); f.m.y.snap(f.home.y - fs / 2); f.m.apply(); }
    });
  };
  const newFood = (k) => {
    const missing = favOnly ? cr.map((c) => c.e.fav).filter((fv) => !plate.some((p) => p && p.ch === fv)) : [];
    const ch = missing.length ? missing[0] : (favOnly && Math.random() < 0.5 ? pick(cr).e.fav : pick(FOODS));
    const node = el('div', 'food', sub.root, ch);
    const f = { ch, node, m: sub.mover(node, { s: 0 }), k, dragging: false, flying: false, home: { x: 0, y: 0 } };
    return f;
  };
  plate = Array.from({ length: 6 }, () => null);
  for (let k = 0; k < 6; k++) plate[k] = newFood(k);
  layout();
  plate.forEach((f, i) => sub.later(() => { f.m.s.cfg(0.5, 0.45); f.m.s.t = 1; f.m.kick(); }, 300 + 60 * i));
  sub.on(window, 'resize', () => requestAnimationFrame(layout));
  const home = (f, vx = 0, vy = 0) => { f.flying = false; f.m.x.cfg(0.7, 0.45); f.m.y.cfg(0.7, 0.45); f.m.x.t = f.home.x - fs / 2; f.m.y.t = f.home.y - fs / 2; f.m.x.vel = vx; f.m.y.vel = vy; f.m.s.t = 1; f.m.kick(); };
  const replace = (f) => { f.node.remove(); const i = plate.indexOf(f); plate[i] = null; const nf = newFood(f.k); plate[i] = nf; layout(); nf.m.s.cfg(0.5, 0.45); nf.m.s.t = 1; nf.m.kick(); };
  const feed = (f, c) => {
    const ok = !favOnly || f.ch === c.e.fav;
    f.flying = true;
    f.m.x.cfg(0.85, 0.32); f.m.y.cfg(0.85, 0.32); f.m.x.t = c.x - fs / 2; f.m.y.t = c.y + c.cs * 0.1 - fs / 2; f.m.kick();
    if (!ok) {
      sub.later(() => {
        c.m.r.cfg(0.3, 0.3); c.m.r.vel += 500; c.m.kick(); Snd.hmm();
        Say.say(`I want ${c.e.food}!`); home(f);
        const fav = plate.find((x) => x && x.ch === c.e.fav); if (fav) { fav.m.jump(40); fav.m.wiggle(10); }
        c.tm.pulse(0.4);
      }, 260);
      return;
    }
    sub.later(() => {
      f.m.s.cfg(1, 0.2); f.m.s.t = 0; f.m.kick();
      c.m.squash(0.5); c.m.pulse(0.2); Snd.munch();
      Say.say(pick(['Yum!', 'Yummy!', 'Mmm, yum yum!', 'Delicious!']));
      burst(sub.root, c.x, c.y, ['💖', '✨', '😋'], 5, 140);
      sub.later(() => replace(f), 350);
      if (onEat) onEat(c, f);
    }, 280);
  };
  makeDrag(sub, {
    find: (e) => { const n = e.target.closest('.food'); const f = n && plate.find((x) => x && x.node === n); return f && !f.flying ? f : null; },
    onStart: (f, p, d) => { d.ox = p.x - f.m.x.v; d.oy = p.y - f.m.y.v; f.m.s.cfg(0.6, 0.25); f.m.s.t = 1.2; f.m.kick(); Snd.blip(700, 0.12); f.node.classList.add('drag'); },
    onMove: (f, p, d) => { f.m.x.snap(p.x - d.ox); f.m.y.snap(p.y - d.oy); f.m.apply(); },
    onEnd: (f, { tap, vx, vy }) => {
      f.node.classList.remove('drag'); f.m.s.cfg(0.6, 0.3); f.m.s.t = 1; f.m.kick();
      const cx = f.m.x.v + fs / 2, cy = f.m.y.v + fs / 2;
      let c = null;
      if (tap) c = cr.find((x) => !favOnly || x.e.fav === f.ch) || cr[0]; // a tap feeds whoever wants it
      else { const near = cr.map((x) => [x, Math.hypot(x.x - cx, x.y - cy)]).sort((a, b) => a[1] - b[1])[0]; if (near[1] < near[0].cs * 0.8) c = near[0]; }
      if (c) feed(f, c); else home(f, vx, vy);
    },
  });
  cr.forEach((c) => sub.on(c.wrap, 'pointerdown', () => { c.m.wiggle(10); c.m.squash(0.3); lastVoice[c.e.v] = 0; speak(c.e.v); }));
  return { cr, plate };
}
function Feed(env) {
  env.root.className = 'screen game feed';
  const E = (loop, k = 0) => EATERS[(loop * 3 + k) % EATERS.length];
  const hungry = { goal: 5, intro: (l) => `${E(l).name} is hungry!`, start(ctx) { feedStage(ctx.sub, { eaters: [E(ctx.loop)], favOnly: false, onEat: () => ctx.win() }); } };
  const fav = { goal: 3, intro: (l) => `${E(l, 1).name} wants ${E(l, 1).food}!`, start(ctx) { feedStage(ctx.sub, { eaters: [E(ctx.loop, 1)], favOnly: true, onEat: () => ctx.win() }); } };
  const friends = (n) => ({ goal: n * 2 + (n === 3 ? 0 : 2), intro: 'Feed everyone!', start(ctx) { feedStage(ctx.sub, { eaters: Array.from({ length: n }, (_, k) => E(ctx.loop, k + 2)), favOnly: true, onEat: () => ctx.win() }); } });
  const salad = {
    goal: 5, intro: "Let's make fruit salad!",
    start(ctx) {
      const sub = ctx.sub;
      addScene(sub, 'picnic');
      const W = () => sub.root.clientWidth, H = () => sub.root.clientHeight;
      const bowl = el('div', 'bowl', sub.root, '🥣');
      const monkey = el('div', 'salad-monkey', sub.root, '🐵');
      const mm = sub.mover(monkey, { s: 0 });
      const fruits = ['🍓', '🍌', '🍎', '🍇', '🍊', '🍉', '🍐', '🍒'];
      let count = 0;
      const row = shuffle(fruits).slice(0, 6).map((ch, i) => {
        const n = el('div', 'food', sub.root, ch); const m = sub.mover(n, { s: 0 });
        sub.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 200 + i * 80);
        return { n, m, used: false, i };
      });
      const place = () => {
        const fsz = Math.min(W() / 8, 120);
        row.forEach((f) => { f.n.style.fontSize = fsz * 0.8 + 'px'; f.n.style.width = f.n.style.height = fsz + 'px'; if (!f.used) { f.m.x.snap(W() * (f.i + 0.5) / 6 - fsz / 2); f.m.y.snap(H() * 0.78 - fsz / 2); f.m.apply(); } });
        Object.assign(bowl.style, { left: (W() / 2) + 'px', top: (H() * 0.42) + 'px' });
        Object.assign(monkey.style, { left: (W() * 0.78) + 'px', top: (H() * 0.3) + 'px' });
        return fsz;
      };
      let fsz = place();
      sub.on(window, 'resize', () => requestAnimationFrame(() => { fsz = place(); }));
      const add = (f) => {
        if (f.used || ctx.busy()) return;
        f.used = true; count++;
        f.m.x.cfg(0.85, 0.35); f.m.y.cfg(0.85, 0.35); f.m.x.t = W() / 2 - fsz / 2; f.m.y.t = H() * 0.42 - fsz / 2; f.m.kick();
        sub.later(() => { f.m.s.cfg(1, 0.25); f.m.s.t = 0.4; f.m.o.t = 0; f.m.kick(); Snd.splash(); }, 300);
        Say.say(NUM_WORDS[count] + '!'); bigNumber(sub, count, W() / 2, H() * 0.3, pick(Object.values(COLORS)));
        const done = ctx.win();
        if (done) { mm.s.cfg(0.5, 0.45); mm.s.t = 1; mm.kick(); sub.later(() => { mm.jump(50); Snd.munch(); lastVoice.monkey = 0; speak('monkey'); Say.say('Yummy!', { delay: 600 }); }, 500); }
      };
      makeDrag(sub, {
        find: (e) => { const f = row.find((x) => x.n === e.target.closest('.food')); return f && !f.used ? f : null; },
        onStart: (f, p, d) => { d.ox = p.x - f.m.x.v; d.oy = p.y - f.m.y.v; f.m.s.cfg(0.6, 0.25); f.m.s.t = 1.2; f.m.kick(); },
        onMove: (f, p, d) => { f.m.x.snap(p.x - d.ox); f.m.y.snap(p.y - d.oy); f.m.apply(); },
        onEnd: (f) => { f.m.s.t = 1; f.m.kick(); add(f); }, // drop anywhere or tap: in it goes
      });
    },
  };
  playChapters(env, [hungry, fav, friends(2), salad, friends(3)]);
}

/* ═══════════════════ SHAPES — 5 chapters ═══════════════════ */
function shapeBoard(sub, ids, ctx) {
  addScene(sub, 'sky');
  const board = el('div', 'board', sub.root);
  let size = 100, holes = [], homes = [];
  const list = ids.map((id) => SHAPE_POOL.find((s) => s.id === id));
  const holeOrder = shuffle(list.map((_, i) => i));
  const items = list.map((sh, k) => {
    const hole = el('div', 'hole', sub.root);
    hole.innerHTML = `<svg viewBox="0 0 100 100"><g class="glow" fill="none" stroke="#fff" stroke-width="12">${sh.svg}</g><g fill="rgba(70,35,10,0.5)" stroke="rgba(70,35,10,0.5)">${sh.svg}</g></svg>`;
    const node = el('div', 'shape', sub.root);
    node.innerHTML = `<svg viewBox="0 0 100 100"><g transform="translate(0 5)" fill="rgba(0,0,0,0.16)" stroke="rgba(0,0,0,0.16)">${sh.svg}</g><g fill="${sh.col}" stroke="${sh.col}">${sh.svg}</g><g fill="rgba(255,255,255,0.28)" stroke="none" transform="translate(50 50) scale(0.42) translate(-64 -70)">${sh.svg}</g>${FACE}</svg>`;
    return { sh, k: holeOrder[k], hole, node, m: sub.mover(node, { s: 0 }), hm: sub.mover(hole), placed: false, dragging: false, note: mtof([67, 72, 76, 79, 84, 88][k % 6]) };
  });
  const order = shuffle(items.map((it) => it.k));
  const layout = () => {
    const W = sub.root.clientWidth, H = sub.root.clientHeight, n = items.length, portrait = H > W;
    const perRow = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2;
    size = Math.min(W / (perRow * 1.6 + 0.6), (H * 0.4) / (rows * 1.35 + 0.3), portrait ? 190 : 210);
    const bw = Math.min(W * 0.9, perRow * size * 1.6 + size * 0.6), bh = rows * size * 1.35 + size * 0.35;
    const bx = (W - bw) / 2, by = Math.max(86, H * 0.11);
    Object.assign(board.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    holes = items.map((_, k) => {
      const r = rows === 1 ? 0 : Math.floor(k / perRow), cI = rows === 1 ? k : k % perRow;
      const inRow = rows === 1 ? n : (r === 0 ? perRow : n - perRow);
      return { x: bx + bw * (cI + 0.5) / inRow, y: by + size * 0.2 + size * 1.35 * (r + 0.5) };
    });
    const top = by + bh + size * 0.2, avail = H - top, hr = n <= 3 ? 1 : 2, perH = Math.ceil(n / hr);
    homes = Array.from({ length: n }, (_, k) => { const r = Math.floor(k / perH), cI = k % perH, inRow = r === 0 ? perH : n - perH; return { x: W * (cI + 0.5) / inRow, y: top + avail * (hr === 1 ? 0.5 : (r + 0.5) / 2) }; });
    for (const it of items) {
      for (const node of [it.hole, it.node]) { node.style.width = size + 'px'; node.style.height = size + 'px'; }
      const hp = holes[it.k]; it.hm.x.snap(hp.x - size / 2); it.hm.y.snap(hp.y - size / 2); it.hm.s.snap(1.08); it.hm.apply();
      const tp = it.placed ? hp : homes[order.indexOf(it.k)];
      if (!it.dragging) { it.m.x.snap(tp.x - size / 2); it.m.y.snap(tp.y - size / 2); it.m.apply(); }
    }
  };
  layout();
  items.forEach((it, i) => sub.later(() => { it.m.s.cfg(0.5, 0.45); it.m.s.t = 1; it.m.kick(); Snd.hop(); }, 120 * i + 100));
  sub.on(window, 'resize', () => requestAnimationFrame(layout));
  const snapR = () => Math.max(size * 1.4, Math.min(sub.root.clientWidth, sub.root.clientHeight) * 0.22);
  makeDrag(sub, {
    find: (e) => { const n = e.target.closest('.shape'); const it = n && items.find((x) => x.node === n); return it && !it.placed ? it : null; },
    onStart: (it, p, d) => { d.ox = p.x - it.m.x.v; d.oy = p.y - it.m.y.v; it.node.classList.add('drag'); it.m.x.snap(it.m.x.v); it.m.y.snap(it.m.y.v); it.m.s.cfg(0.6, 0.25); it.m.s.t = 1.14; it.m.kick(); Snd.blip(it.note, 0.14); Say.say(it.sh.name + '!', { polite: true }); it.hole.classList.add('near'); },
    onMove: (it, p, d) => {
      const W = sub.root.clientWidth, H = sub.root.clientHeight;
      let tx = clamp(p.x - d.ox, -size * 0.2, W - size * 0.8), ty = clamp(p.y - d.oy, -size * 0.2, H - size * 0.8);
      const hp = holes[it.k], cx = tx + size / 2, cy = ty + size / 2, dist = Math.hypot(hp.x - cx, hp.y - cy), R = snapR();
      if (dist < R) { const pull = (1 - dist / R) * 0.5; tx += (hp.x - cx) * pull; ty += (hp.y - cy) * pull; }
      it.m.x.snap(tx); it.m.y.snap(ty); it.m.apply();
    },
    onEnd: (it, { vx, vy, tap }) => {
      it.node.classList.remove('drag');
      if (tap) { it.m.jump(36); it.m.wiggle(8); Snd.hop(); it.hm.pulse(0.25); setTimeout(() => it.hole.classList.remove('near'), 900); it.m.s.cfg(0.6, 0.35); it.m.s.t = 1; it.m.kick(); return; }
      const hp = holes[it.k], cx = it.m.x.v + size / 2, cy = it.m.y.v + size / 2;
      const near = Math.min(Math.hypot(hp.x - cx, hp.y - cy), Math.hypot(hp.x - cx - project(vx), hp.y - cy - project(vy)));
      if (near < snapR()) {
        it.placed = true; it.node.classList.add('in');
        it.m.x.cfg(0.8, 0.35); it.m.y.cfg(0.8, 0.35); it.m.x.t = hp.x - size / 2; it.m.y.t = hp.y - size / 2; it.m.x.vel = vx * 0.5; it.m.y.vel = vy * 0.5;
        it.m.s.cfg(0.5, 0.4); it.m.s.t = 0.96; it.m.kick(); it.hole.classList.remove('near');
        Snd.thunk(); setTimeout(() => Snd.bell(it.note, 0.2), 90);
        Say.say(it.sh.cname + ' ' + it.sh.name.toLowerCase() + '!');
        burst(sub.root, hp.x, hp.y, ['✨', '⭐', '💖'], 6);
        if (items.every((x) => x.placed)) items.forEach((x, i) => sub.later(() => { x.m.jump(40); x.m.wiggle(10); }, 400 + i * 90));
        ctx.win(it.sh.col);
      } else {
        it.hole.classList.remove('near');
        const h = homes[order.indexOf(it.k)];
        it.m.x.cfg(0.75, 0.45); it.m.y.cfg(0.75, 0.45); it.m.x.t = h.x - size / 2; it.m.y.t = h.y - size / 2; it.m.x.vel = vx; it.m.y.vel = vy; it.m.s.t = 1; it.m.kick();
      }
    },
  });
  makeHint(sub, () => { const it = items.find((x) => !x.placed && !x.dragging); return it && { x: it.m.x.v + size / 2, y: it.m.y.v + size * 0.7 }; });
}
const BALL = (col) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="44" fill="rgba(0,0,0,0.15)"/><circle cx="50" cy="50" r="44" fill="${col}"/><ellipse cx="36" cy="30" rx="13" ry="8" fill="#fff" opacity="0.45"/>${FACE}</svg>`;
const BUCKET = (col) => `<svg viewBox="0 0 120 110"><path d="M10 20 H110 L98 104 H22 Z" fill="${col}"/><path d="M10 20 H110 L106 38 H14 Z" fill="rgba(255,255,255,0.35)"/><ellipse cx="60" cy="20" rx="50" ry="10" fill="rgba(0,0,0,0.25)"/></svg>`;
function colourSort(sub, ctx) {
  addScene(sub, 'sky');
  const cols = ctx.loop ? ['red', 'blue', 'yellow', 'green'] : ['red', 'blue', 'yellow'];
  const buckets = cols.map((c) => { const b = el('div', 'bucket', sub.root); b.innerHTML = BUCKET(COLORS[c]); return { c, b, m: sub.mover(b) }; });
  const balls = Array.from({ length: 6 }, (_, i) => { const c = cols[i % cols.length]; const n = el('div', 'ball', sub.root); n.innerHTML = BALL(COLORS[c]); return { c, n, m: sub.mover(n, { s: 0 }), done: false, dragging: false, i }; });
  shuffle(balls).forEach((b, k) => { b.slot = k; });
  let bs = 100, ks = 140;
  const layout = () => {
    const W = sub.root.clientWidth, H = sub.root.clientHeight;
    bs = Math.min(W / 8, H / 6, 140); ks = Math.min(W / (cols.length + 1), 220);
    buckets.forEach((k, i) => { Object.assign(k.b.style, { width: ks + 'px', height: ks * 0.92 + 'px', left: (W * (i + 0.5) / cols.length - ks / 2) + 'px', top: (H * 0.66) + 'px' }); k.x = W * (i + 0.5) / cols.length; k.y = H * 0.66 + ks * 0.3; });
    balls.forEach((b) => { b.n.style.width = b.n.style.height = bs + 'px'; b.home = { x: W * ((b.slot % 6) + 0.5) / 6, y: H * 0.3 }; if (!b.done && !b.dragging) { b.m.x.snap(b.home.x - bs / 2); b.m.y.snap(b.home.y - bs / 2); b.m.apply(); } });
  };
  layout();
  balls.forEach((b, i) => sub.later(() => { b.m.s.cfg(0.5, 0.45); b.m.s.t = 1; b.m.kick(); }, 150 + i * 90));
  sub.on(window, 'resize', () => requestAnimationFrame(layout));
  const drop = (b) => {
    const k = buckets.find((x) => x.c === b.c);
    b.done = true; b.m.x.cfg(0.8, 0.35); b.m.y.cfg(0.8, 0.35); b.m.x.t = k.x - bs / 2; b.m.y.t = k.y - bs / 2; b.m.kick();
    sub.later(() => { b.m.s.cfg(1, 0.25); b.m.s.t = 0.5; b.m.o.t = 0; b.m.kick(); k.m.squash(0.3); k.m.pulse(0.2); Snd.thunk(); }, 320);
    Say.say(cap(b.c) + '!'); burst(sub.root, k.x, k.y - 40, ['✨', '⭐'], 5);
    ctx.win(COLORS[b.c]);
  };
  makeDrag(sub, {
    find: (e) => { const b = balls.find((x) => x.n === e.target.closest('.ball')); return b && !b.done ? b : null; },
    onStart: (b, p, d) => { d.ox = p.x - b.m.x.v; d.oy = p.y - b.m.y.v; b.m.s.cfg(0.6, 0.25); b.m.s.t = 1.15; b.m.kick(); Say.say(cap(b.c) + '!', { polite: true }); buckets.find((x) => x.c === b.c).m.pulse(0.25); },
    onMove: (b, p, d) => { b.m.x.snap(p.x - d.ox); b.m.y.snap(p.y - d.oy); b.m.apply(); },
    onEnd: (b, { tap }) => {
      b.m.s.t = 1; b.m.kick();
      const cx = b.m.x.v + bs / 2, cy = b.m.y.v + bs / 2;
      const near = buckets.map((k) => [k, Math.hypot(k.x - cx, k.y - cy)]).sort((x, y) => x[1] - y[1])[0];
      if (tap || near[0].c === b.c || cy > sub.root.clientHeight * 0.5) drop(b); // forgiving: taps and drops near the buckets go home
      else { b.m.x.cfg(0.7, 0.45); b.m.y.cfg(0.7, 0.45); b.m.x.t = b.home.x - bs / 2; b.m.y.t = b.home.y - bs / 2; b.m.kick(); }
    },
  });
}
function Shapes(env) {
  env.root.className = 'screen game shapes';
  const lvl = (ids, intro) => ({ goal: ids.length, intro, start(ctx) { shapeBoard(ctx.sub, ids, ctx); } });
  playChapters(env, [
    lvl(['circle', 'square'], 'Put the shapes in their homes!'),
    lvl(['circle', 'square', 'tri'], 'More shapes!'),
    { goal: 6, intro: 'Sort the colours!', start(ctx) { colourSort(ctx.sub, ctx); } },
    lvl(['circle', 'square', 'tri', 'star'], 'More shapes!'),
    { goal: 5, intro: 'More shapes!', start(ctx) { shapeBoard(ctx.sub, shuffle(SHAPE_POOL).slice(0, 5).map((s) => s.id), ctx); } },
  ]);
}

/* ═══════════════════ SEA — 5 chapters ═══════════════════ */
function seaWorld(sub, o = {}) {
  const S = makeCanvas(sub), c = S.c;
  const unit = () => clamp(Math.min(S.w, S.h) * 0.13, 70, 150);
  const W = { S, fish: [], foods: [], bubbles: [], ripples: [], extra: null, T: 0 };
  W.add = (ch, name, opts = {}) => {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const f = Object.assign({ ch, name, x: opts.fromEdge ? (dir > 0 ? -150 : S.w + 150) : rand(0, S.w), y: rand(0.16, 0.66), size: ch === '🐳' ? 1.5 : ch === '🐢' ? 1.2 : 1, dir, speed: rand(40, 80), ph: rand(0, 6.28), boost: 0, spin: new Spring(0, 0.6, 0.5), sc: new Spring(1, 0.4, 0.4) }, opts);
    W.fish.push(f); return f;
  };
  const weeds = Array.from({ length: 8 }, (_, i) => ({ x: (i + 0.5) / 8, h: rand(0.12, 0.26), ph: rand(0, 6.28), col: pick(['#2f9e44', '#40c057', '#37b24d', '#66a80f']) }));
  const shells = Array.from({ length: 6 }, () => ({ x: Math.random(), ch: pick(['🐚', '⭐', '🪸']) }));
  const bg = makeLayer(S, (cc, w, h) => {
    const g = cc.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fdcff'); g.addColorStop(0.5, '#2aa5e0'); g.addColorStop(1, '#0e5fa3');
    cc.fillStyle = g; cc.fillRect(0, 0, w, h);
    cc.globalAlpha = 0.08; cc.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { const x = ((i + 0.3) / 4) * w; cc.beginPath(); cc.moveTo(x - 30, 0); cc.lineTo(x + 30, 0); cc.lineTo(x + 140, h); cc.lineTo(x + 40, h); cc.fill(); }
    cc.globalAlpha = 1; const sy = h * 0.93; cc.fillStyle = '#f2d38b'; cc.beginPath(); cc.moveTo(0, sy);
    for (let x = 0; x <= w; x += 40) cc.lineTo(x, sy + Math.sin(x * 0.01) * 10);
    cc.lineTo(w, h); cc.lineTo(0, h); cc.fill();
    for (const s of shells) drawSprite(cc, s.ch, 30, s.x * w, h * 0.965);
  });
  W.fy = (f) => f.y * S.h + Math.sin(W.T * 1.2 + f.ph) * 14;
  W.addBubbles = (x, y, n) => { for (let i = 0; i < n && W.bubbles.length < 160; i++) W.bubbles.push({ x: x + rand(-20, 20), y: y + rand(-10, 10), r: rand(4, 12), vy: rand(60, 140), ph: rand(0, 6) }); };
  W.hit = (x, y) => { const U = unit(); let best = null, bd = Infinity; for (const f of W.fish) { const d = Math.hypot(f.x - x, W.fy(f) - y); if (d < U * f.size * 0.7 + 34 && d < bd) { best = f; bd = d; } } return best; };
  sub.on(sub.root, 'pointerdown', (e) => {
    const p = pos(sub, e); const f = W.hit(p.x, p.y);
    if (f) { if (!reduced()) { f.spin.t += (f.dir || 1) * 360; f.sc.vel += 9; } f.boost = 3; Snd.blub(); W.addBubbles(p.x, p.y, 8); if (o.onFish) o.onFish(f, p); }
    else { W.ripples.push({ x: p.x, y: p.y, r: 10, life: 0.9 }); Snd.splash(); W.addBubbles(p.x, p.y, 5); if (o.onWater) o.onWater(p); }
  });
  sub.tick((dt, t) => {
    W.T = t; const U = unit();
    bg();
    c.lineCap = 'round';
    for (const w of weeds) { const x = w.x * S.w, top = S.h * (0.93 - w.h), sway = reduced() ? 0 : Math.sin(t * 0.9 + w.ph) * 26; c.strokeStyle = w.col; c.lineWidth = 16; c.beginPath(); c.moveTo(x, S.h * 0.95); c.quadraticCurveTo(x - sway, (top + S.h) / 2, x + sway, top); c.stroke(); }
    if (W.under) W.under(c, dt, t);
    for (const f of W.fish) {
      f.spin.step(dt); f.sc.step(dt); f.boost = Math.max(0, f.boost - dt * 3);
      if (f.seek) {
        const ty = f.seek.y, dx = f.seek.x - f.x, dy = ty - W.fy(f);
        const d = Math.hypot(dx, dy) || 1, v = 190 * dt;
        f.x += dx / d * v; f.y += (dy / d * v) / S.h; f.dir = dx > 0 ? 1 : -1;
      } else {
        f.x += f.dir * f.speed * (1 + f.boost) * dt;
        const m = U * f.size;
        if (f.x > S.w + m) { f.x = -m; f.y = rand(0.16, 0.66); }
        if (f.x < -m) { f.x = S.w + m; f.y = rand(0.16, 0.66); }
      }
      const m = U * f.size;
      c.save(); c.translate(f.x, W.fy(f)); c.rotate(f.spin.v * Math.PI / 180); c.scale(-f.dir * f.sc.v, f.sc.v);
      if (f.draw) f.draw(c, m); else drawSprite(c, f.ch, m, 0, 0);
      c.restore();
      if (f.badge) { c.font = `900 ${Math.round(U * 0.55)}px ui-rounded, system-ui`; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#fff'; c.fillStyle = '#ff6fb5'; c.strokeText(String(f.badge), f.x, W.fy(f) - m * 0.6); c.fillText(String(f.badge), f.x, W.fy(f) - m * 0.6); }
    }
    if (Math.random() < dt * 2) W.addBubbles(rand(0, S.w), S.h * 0.95, 1);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2.5;
    for (let i = W.bubbles.length - 1; i >= 0; i--) { const b = W.bubbles[i]; b.y -= b.vy * dt; b.x += Math.sin(t * 3 + b.ph) * 20 * dt; if (b.y < -20) { W.bubbles.splice(i, 1); continue; } c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.283); c.stroke(); }
    for (let i = W.ripples.length - 1; i >= 0; i--) { const r = W.ripples[i]; r.life -= dt; r.r += 240 * dt; if (r.life <= 0) { W.ripples.splice(i, 1); continue; } c.strokeStyle = `rgba(255,255,255,${r.life * 0.8})`; c.lineWidth = 5; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke(); }
    if (W.extra) W.extra(c, dt, t);
  });
  return W;
}
const drawnFish = (col) => (c, m) => {
  c.fillStyle = col; c.beginPath(); c.ellipse(-m * 0.05, 0, m * 0.42, m * 0.27, 0, 0, 6.283); c.fill();
  c.beginPath(); c.moveTo(m * 0.3, 0); c.lineTo(m * 0.55, -m * 0.22); c.lineTo(m * 0.55, m * 0.22); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-m * 0.12, -m * 0.08, m * 0.18, m * 0.08, 0, 0, 6.283); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-m * 0.28, -m * 0.05, m * 0.07, 0, 6.283); c.fill();
  c.fillStyle = '#2b1d33'; c.beginPath(); c.arc(-m * 0.3, -m * 0.05, m * 0.04, 0, 6.283); c.fill();
};
function Sea(env) {
  env.root.className = 'screen game';
  const friends = {
    goal: 8, intro: 'Tap the sea friends!',
    start(ctx) {
      const ok = gate();
      const W = seaWorld(ctx.sub, { onFish(f) { if (f.name) Say.say(f.name + '!'); if (f.ch === '🐳') speak('whale'); if (f.ch === '🦭') speak('seal'); if (!ctx.busy() && ok(500)) ctx.win(); } });
      SEA_FRIENDS.slice(0, 5 + Math.min(ctx.loop * 2, 7)).forEach(([ch, name]) => W.add(ch, name));
    },
  };
  const feeding = {
    goal: 6, intro: 'Feed the fish!',
    start(ctx) {
      const W = seaWorld(ctx.sub, {
        onWater(p) { for (let i = 0; i < 3; i++) W.foods.push({ x: p.x + rand(-30, 30), y: p.y + rand(-10, 10), vy: rand(30, 50) }); },
        onFish(f) { if (f.name) Say.say(f.name + '!', { polite: true }); },
      });
      ['🐠', '🐟', '🐡', '🐠', '🐢'].forEach((ch, i) => W.add(ch, ['Fish', 'Fish', 'Puffer fish', 'Fish', 'Turtle'][i]));
      W.under = (c, dt) => {
        const S = W.S;
        for (let i = W.foods.length - 1; i >= 0; i--) {
          const fd = W.foods[i]; fd.y = Math.min(S.h * 0.9, fd.y + fd.vy * dt);
          c.fillStyle = '#c47a2c'; c.beginPath(); c.arc(fd.x, fd.y, 7, 0, 6.283); c.fill();
          c.fillStyle = '#e9a85a'; c.beginPath(); c.arc(fd.x - 2, fd.y - 2, 3, 0, 6.283); c.fill();
        }
        for (const f of W.fish) {
          let best = null, bd = 520;
          for (const fd of W.foods) { const d = Math.hypot(fd.x - f.x, fd.y - W.fy(f)); if (d < bd) { bd = d; best = fd; } }
          f.seek = best;
          if (best && bd < 34) {
            W.foods.splice(W.foods.indexOf(best), 1); f.seek = null; f.sc.vel += 8;
            Snd.munch(); W.addBubbles(f.x, W.fy(f), 6); burst(ctx.sub.root, f.x, W.fy(f), ['💖', '✨'], 3, 90);
            if (!ctx.busy()) { ctx.win(); Say.say(pick(['Yum!', 'Yummy!']), { polite: true }); }
          }
        }
      };
      makeHint(ctx.sub, () => ({ x: W.S.w * 0.5, y: W.S.h * 0.3 }), 6000);
    },
  };
  const counting = {
    goal: (l) => Math.min(3 + l, 6), intro: 'Count the fish!',
    start(ctx) {
      const n = Math.min(3 + ctx.loop, 6); let k = 0;
      const ok = gate();
      const W = seaWorld(ctx.sub, {
        onFish(f) {
          if (!f.counter || f.badge || ctx.busy() || !ok(600)) return;
          f.badge = ++k; Say.say(NUM_WORDS[k] + '!'); Snd.count(k); ctx.win();
        },
      });
      for (let i = 0; i < n; i++) { const f = W.add('🐠', 'Fish', { counter: true, speed: rand(30, 50), y: 0.18 + 0.6 * (i + 0.5) / n }); f.x = W.S.w * (0.15 + 0.7 * Math.random()); }
      makeHint(ctx.sub, () => { const f = W.fish.find((x) => x.counter && !x.badge); return f && { x: f.x, y: W.fy(f) + 30 }; }, 7000);
    },
  };
  const findTurtle = {
    goal: 3, intro: 'Find the turtle!',
    start(ctx) {
      const W = seaWorld(ctx.sub, {});
      ['🐟', '🐠'].forEach((ch) => W.add(ch, 'Fish'));
      const bushes = [0.15, 0.38, 0.62, 0.85].map((x) => ({ x, open: 0, hider: null }));
      let wait = false;
      const hide = () => { const hs = shuffle(['🐢', '🦀', '🐚', '🐙']); bushes.forEach((b, i) => { b.hider = hs[i]; b.open = 0; }); };
      hide();
      const by = () => W.S.h * 0.78, bs = () => Math.min(W.S.w / 5, 220);
      W.extra = (c, dt) => {
        for (const b of bushes) {
          const x = b.x * W.S.w, y = by(), s = bs();
          if (b.open > 0) { b.open -= dt; const rise = Math.min(1, (1.8 - b.open) * 4); drawSprite(c, b.hider, s * 0.55, x, y - s * 0.25 - rise * s * 0.35); }
          c.fillStyle = '#2f9e44';
          for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45, sway = b.open > 0 ? (k < 2 ? -0.35 : k > 2 ? 0.35 : 0) : 0; c.save(); c.translate(x, y + s * 0.35); c.rotate(a * 0.6 + sway); c.beginPath(); c.ellipse(0, -s * 0.4, s * 0.16, s * 0.45, 0, 0, 6.283); c.fill(); c.restore(); }
          c.fillStyle = '#40c057'; c.beginPath(); c.ellipse(x, y + s * 0.25, s * 0.45, s * 0.18, 0, 0, 6.283); c.fill();
        }
      };
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        if (wait || ctx.busy()) return;
        const p = pos(ctx.sub, e), s = bs();
        const b = bushes.find((x) => Math.abs(x.x * W.S.w - p.x) < s * 0.55 && p.y > by() - s * 0.8 && p.y < by() + s * 0.6);
        if (!b || b.open > 0) return;
        b.open = 1.8; Snd.splash();
        if (b.hider === '🐢') {
          wait = true; Say.say(['Peekaboo!', 'Turtle!']);
          burst(ctx.sub.root, b.x * W.S.w, by() - s * 0.4, ['✨', '💖', '⭐'], 8, 170);
          const done = ctx.win();
          ctx.sub.later(() => { wait = false; if (!done) { hide(); Say.say('Find the turtle!'); } }, 2200);
        } else Say.say(b.hider === '🦀' ? 'Crab!' : b.hider === '🐙' ? 'Octopus!' : 'Fish!', { polite: true });
      });
      makeHint(ctx.sub, () => { const b = bushes.find((x) => x.hider === '🐢'); return b && { x: b.x * W.S.w, y: by() }; }, 10000);
    },
  };
  const colourFish = {
    goal: 5, intro: (l) => `Tap the ${['red', 'blue', 'yellow', 'green'][l % 4]} fish!`,
    start(ctx) {
      const target = ['red', 'blue', 'yellow', 'green'][ctx.loop % 4];
      const others = shuffle(['orange', 'purple', 'pink'].concat(['red', 'blue', 'yellow', 'green'].filter((c) => c !== target))).slice(0, 2);
      const ok = gate();
      const W = seaWorld(ctx.sub, {
        onFish(f) {
          if (!f.cname || ctx.busy()) return;
          if (f.cname === target && ok(600)) { ctx.win(COLORS[target]); Say.say([cap(target) + '!', NUM_WORDS[ctx.hud.count] + '!']); }
          else if (f.cname !== target) Say.say(cap(f.cname) + '!', { polite: true });
        },
      });
      const cols = [target, target, target, others[0], others[1], target, others[0]];
      cols.forEach((cn) => W.add('', null, { cname: cn, draw: drawnFish(COLORS[cn]), speed: rand(35, 60) }));
      makeHint(ctx.sub, () => { const f = W.fish.find((x) => x.cname === target && x.x > 80 && x.x < W.S.w - 80); return f && { x: f.x, y: W.fy(f) + 30 }; }, 8000);
    },
  };
  playChapters(env, [friends, feeding, counting, findTurtle, colourFish]);
}
