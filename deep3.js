/* Zoey's Games — deep rebuilds, part 3: ABC, 123, Paint, Xylophone, Puzzle, Balloons, Keys, Fireworks. */
'use strict';

/* ═══════════════════ ABC — 5 chapters ═══════════════════ */
const abcPhrase = (i) => `${ABC[i][0]} is for ${ABC[i][1]}!`;
const abcCol = (i) => LETTER_COLS[i % LETTER_COLS.length];
function letterExplore(sub, ctx, from, count) {
  addScene(sub, 'garden');
  const area = el('div', 'abc-area', sub.root);
  const card = el('div', 'lcard', area);
  const big = el('div', 'lbig', card), pic = el('div', 'lpic', card);
  const next = el('div', 'lnext', area); next.innerHTML = ARROW;
  const cm = sub.mover(card, { s: 0 }), bm = sub.mover(big), pm = sub.mover(pic), nm = sub.mover(next, { s: 0 });
  let k = 0, heard = new Set(), shownAt = 0;
  const idx = () => (from + k) % 26;
  const show = (dir) => {
    const i = idx(), [L, , e] = ABC[i];
    big.innerHTML = `${L}<small>${L.toLowerCase()}</small>`; big.style.color = abcCol(i);
    pic.textContent = e; card.style.setProperty('--c', abcCol(i));
    cm.x.snap(dir * sub.root.clientWidth * 0.6); cm.s.snap(dir ? 1 : 0); cm.o.snap(dir ? 0 : 1); cm.apply();
    cm.x.cfg(0.8, 0.45); cm.s.cfg(0.55, 0.45); cm.o.cfg(1, 0.3); cm.x.t = 0; cm.s.t = 1; cm.o.t = 1; cm.kick();
    nm.s.t = 0; nm.kick(); next.classList.remove('ready'); shownAt = performance.now();
  };
  const goNext = () => { if (k >= count - 1) return; Snd.whoosh(); cm.x.cfg(1, 0.3); cm.x.t = -sub.root.clientWidth * 0.7; cm.o.t = 0; cm.kick(); k++; sub.later(() => show(1), 220); };
  const tap = () => {
    if (ctx.busy()) return;
    if (heard.has(k) && performance.now() - shownAt > 1200) { goNext(); return; }
    const i = idx();
    Say.say(abcPhrase(i)); shownAt = performance.now();
    if (ABC_SOUNDS[ABC[i][1]]) setTimeout(() => { lastVoice[ABC_SOUNDS[ABC[i][1]]] = 0; speak(ABC_SOUNDS[ABC[i][1]]); }, 1500);
    bm.press(0.9); setTimeout(() => bm.release(), 120); bm.wiggle(10); pm.jump(50); pm.squash(0.3);
    const p = centerOf(card, sub); burst(sub.root, p.x, p.y, ['✨', '⭐', '💖'], 5);
    if (!heard.has(k)) { heard.add(k); ctx.win(abcCol(i)); }
    sub.later(() => { nm.s.cfg(0.45, 0.45); nm.s.t = 1; nm.kick(); next.classList.add('ready'); }, 900);
  };
  sub.on(card, 'pointerdown', tap);
  sub.on(next, 'pointerdown', (e) => { e.stopPropagation(); if (heard.has(k)) { nm.press(0.85); setTimeout(() => nm.release(), 120); goNext(); } });
  show(0);
  makeHint(sub, () => (heard.has(k) ? centerOf(next, sub) : centerOf(card, sub)));
}
function letterFind(sub, ctx, pool, n) {
  addScene(sub, 'garden');
  const area = el('div', 'abc-area', sub.root);
  let target = null, nodes = [], wait = false;
  const ask = () => {
    area.innerHTML = '';
    target = pick(pool);
    const others = shuffle(pool.length > n ? pool.filter((i) => i !== target) : Array.from({ length: 26 }, (_, i) => i).filter((i) => i !== target)).slice(0, n - 1);
    const row = el('div', 'lchoices', area);
    nodes = shuffle([target, ...others]).map((i, j) => {
      const b = el('div', 'lbubble', row); b.innerHTML = `${ABC[i][0]}<small>${ABC[i][0].toLowerCase()}</small>`; b.style.setProperty('--c', abcCol(i));
      const m = sub.mover(b, { s: 0 }); sub.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 100 + j * 90);
      sub.on(b, 'pointerdown', () => {
        if (wait || ctx.busy()) return;
        if (i === target) {
          wait = true; m.pulse(0.4); m.jump(40); Snd.chime(); Say.say(abcPhrase(i));
          const p = centerOf(b, sub); burst(sub.root, p.x, p.y, [ABC[i][2], '✨', '⭐'], 8, 170);
          const done = ctx.win(abcCol(i));
          sub.later(() => { wait = false; if (!done) ask(); }, 2000);
        } else { m.wiggle(12); Snd.hmm(); Say.say(ABC[i][0] + '!'); sub.later(() => Say.say(`Find the letter ${ABC[target][0]}!`), 900); }
      });
      b._i = i; return b;
    });
    Say.say(`Find the letter ${ABC[target][0]}!`, { delay: 350 });
  };
  ask();
  makeHint(sub, () => { const b = nodes.find((x) => x._i === target); return b && centerOf(b, sub); }, 8000);
}
function Letters(env) {
  env.root.className = 'screen game abc';
  const base = (l) => (l * 10) % 26;
  const range = (a, n) => Array.from({ length: n }, (_, i) => (a + i) % 26);
  playChapters(env, [
    { goal: 5, intro: "Let's learn letters!", start(ctx) { letterExplore(ctx.sub, ctx, base(ctx.loop), 5); } },
    { goal: 4, intro: null, start(ctx) { letterFind(ctx.sub, ctx, range(base(ctx.loop), 5), 2); } },
    { goal: 6, intro: 'Pop the letters!', start(ctx) {
      const pool = range(base(ctx.loop), 10), ok = gate();
      bubbleField(ctx.sub, { max: 9, every: 0.9, kinds: () => { const i = pick(pool); return { label: ABC[i][0], labelCol: abcCol(i), data: i, r: rand(62, 88) }; },
        onPop(b) { if (ctx.busy() || !ok(1300)) return; Say.say(abcPhrase(b.data)); ctx.win(abcCol(b.data)); } });
    } },
    { goal: 5, intro: "Let's learn letters!", start(ctx) { letterExplore(ctx.sub, ctx, base(ctx.loop) + 5, 5); } },
    { goal: 4, intro: null, start(ctx) { letterFind(ctx.sub, ctx, range(base(ctx.loop), 10), 3); } },
  ]);
}

/* ═══════════════════ 123 — 5 chapters ═══════════════════ */
function numberCount(sub, ctx, seq) {
  addScene(sub, 'meadow');
  const area = el('div', 'num-area', sub.root);
  let si = 0, n = 1, filled = 0, slots = [], numEl = null, nm = null, snd = null, lastFill = 0, wait = false;
  const col = (k) => LETTER_COLS[k % LETTER_COLS.length];
  const show = () => {
    area.innerHTML = ''; n = seq[si]; filled = 0;
    const left = el('div', 'ncard', area);
    numEl = el('div', 'nbig', left, String(n)); numEl.style.color = col(n);
    nm = sub.mover(left, { s: 0 }); nm.s.cfg(0.5, 0.45); nm.s.t = 1; nm.kick();
    const tray = el('div', 'ntray', area); tray.dataset.n = n;
    const [thing, s] = COUNT_THINGS[(n - 1) % COUNT_THINGS.length]; snd = s;
    slots = Array.from({ length: n }, () => { const sl = el('div', 'nslot', tray); const it = el('span', '', sl, thing); return { sl, m: sub.mover(it, { s: 0 }) }; });
    Say.say('Count with me!', { delay: 250 });
  };
  sub.on(sub.root, 'pointerdown', () => {
    if (wait || ctx.busy() || filled >= n || performance.now() - lastFill < 650) return;
    lastFill = performance.now();
    const s = slots[filled++];
    s.m.s.cfg(0.45, 0.42); s.m.s.t = 1; s.m.kick(); s.sl.classList.add('on');
    Snd.count(filled); Say.say(NUM_WORDS[filled] + '!');
    setTimeout(() => { lastVoice[snd] = 0; speak(snd); }, 420);
    const p = centerOf(s.sl, sub); bigNumber(sub, filled, p.x, p.y - 40, col(filled));
    if (filled === n) {
      wait = true;
      sub.later(() => {
        nm.pulse(0.35); nm.wiggle(10); Snd.chime();
        slots.forEach((x, k) => sub.later(() => x.m.jump(30), k * 70));
        const done = ctx.win(col(n));
        sub.later(() => { wait = false; if (!done) { si++; show(); } }, 1500);
      }, 550);
    }
  });
  show();
  makeHint(sub, () => { const s = slots[filled]; return s ? centerOf(s.sl, sub) : null; });
}
function numberFind(sub, ctx, pool) {
  addScene(sub, 'meadow');
  const area = el('div', 'num-area', sub.root);
  const col = (k) => LETTER_COLS[k % LETTER_COLS.length];
  let target = 0, cards = [], wait = false;
  const ask = () => {
    area.innerHTML = ''; target = pick(pool);
    const others = shuffle(pool.filter((x) => x !== target)).slice(0, 2);
    const row = el('div', 'nchoices', area);
    cards = shuffle([target, ...others]).map((k, j) => {
      const b = el('div', 'nchoice', row); b.innerHTML = `<b>${k}</b><span class="dots">${'<i></i>'.repeat(k)}</span>`; b.style.setProperty('--c', col(k));
      const m = sub.mover(b, { s: 0 }); sub.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 100 + j * 90);
      sub.on(b, 'pointerdown', () => {
        if (wait || ctx.busy()) return;
        if (k === target) {
          wait = true; m.pulse(0.4); m.jump(40); Snd.chime(); Say.say(NUM_WORDS[k] + '!');
          const p = centerOf(b, sub); burst(sub.root, p.x, p.y, ['⭐', '✨', '🎉'], 8, 170);
          const done = ctx.win(col(k)); sub.later(() => { wait = false; if (!done) ask(); }, 1600);
        } else { m.wiggle(12); Snd.hmm(); Say.say(NUM_WORDS[k] + '!'); sub.later(() => Say.say(`Find the number ${NUM_WORDS[target]}!`), 900); }
      });
      b._k = k; return b;
    });
    Say.say(`Find the number ${NUM_WORDS[target]}!`, { delay: 350 });
  };
  ask();
  makeHint(sub, () => { const b = cards.find((x) => x._k === target); return b && centerOf(b, sub); }, 8000);
}
function Numbers(env) {
  env.root.className = 'screen game num';
  playChapters(env, [
    { goal: 5, intro: "Let's count!", start(ctx) { numberCount(ctx.sub, ctx, [1, 2, 3, 4, 5]); } },
    { goal: 4, intro: null, start(ctx) { numberFind(ctx.sub, ctx, [1, 2, 3, 4, 5]); } },
    { goal: 6, intro: 'Pop the numbers!', start(ctx) {
      const ok = gate();
      balloonField(ctx.sub, { kinds: () => { const k = randi(1, ctx.loop ? 10 : 5); return { label: String(k), data: k }; },
        onPop(b) { if (ctx.busy() || !ok(700)) return; Say.say(NUM_WORDS[b.data] + '!'); bigNumber(ctx.sub, b.data, b.x, b.y, COLORS[b.col]); ctx.win(COLORS[b.col]); } });
    } },
    { goal: 5, intro: "Let's count!", start(ctx) { numberCount(ctx.sub, ctx, [6, 7, 8, 9, 10]); } },
    { goal: 4, intro: null, start(ctx) { numberFind(ctx.sub, ctx, [6, 7, 8, 9, 10]); } },
  ]);
}

/* ═══════════════════ PAINT — 5 chapters ═══════════════════ */
const REVEALS = [['🐮', 'cow', 'Cow'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🦆', 'duck', 'Duck'], ['🐷', 'pig', 'Pig'],
  ['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'],
  ['🐴', 'horse', 'Horse'], ['🐑', 'sheep', 'Sheep'], ['🐥', 'chick', 'Chick'], ['🐻', 'bear', 'Bear']];
function paintBoard(sub, ctx, mode, page) {
  sub.root.classList.add('paint');
  const BG = '#fffaf0';
  const S = makeCanvas(sub, true), c = S.c;
  const P = makeCanvas(sub, false); P.cv.classList.add('page');
  const clearAll = () => { c.fillStyle = BG; c.fillRect(0, 0, S.w, S.h); };
  S.onresize = (copy) => { clearAll(); if (copy) c.drawImage(copy, 0, 0, copy.width / S.dpr, copy.height / S.dpr); };
  P.onresize = () => drawPage(P.c, page, P.w, P.h);
  clearAll(); drawPage(P.c, page, P.w, P.h);
  let color = null, hueSeed = rand(0, 360);
  const W = () => clamp(Math.min(S.w, S.h) * 0.045, 26, 46);
  const STAMPS = ['🐶', '🐱', '🐰', '🦋', '🌸', '🍓', '🐠', '🐥', '🌈', '🍭'];
  const brushes = new Map();
  let stamps = 0;
  const strokeCol = (b) => color || `hsl(${b.hue},92%,60%)`;
  /* scratch-to-reveal: a hidden animal under a colourful cover */
  const drawStarOn = (cc, x, y, r, col) => { cc.fillStyle = col; cc.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; cc.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } cc.closePath(); cc.fill(); };
  let C2 = null, grid = null, ri = randi(0, REVEALS.length - 1), revealed = false;
  const R = () => clamp(Math.min(S.w, S.h) * 0.08, 46, 80);
  const doReveal = () => {
    const [ch] = REVEALS[ri % REVEALS.length];
    const g = c.createRadialGradient(S.w / 2, S.h * 0.47, 10, S.w / 2, S.h * 0.47, Math.min(S.w, S.h) * 0.6);
    g.addColorStop(0, '#fff7c2'); g.addColorStop(1, '#ffd6e8'); c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    drawSprite(c, ch, Math.min(S.w, S.h) * 0.55, S.w / 2, S.h * 0.47);
    const c2 = C2.c; c2.globalCompositeOperation = 'source-over';
    const g2 = c2.createLinearGradient(0, 0, S.w, S.h); g2.addColorStop(0, '#b794f6'); g2.addColorStop(0.5, '#f78fb3'); g2.addColorStop(1, '#7ed6df');
    c2.fillStyle = g2; c2.fillRect(0, 0, S.w, S.h);
    for (let i = 0; i < 40; i++) drawStarOn(c2, rand(0, S.w), rand(0, S.h), rand(10, 26), 'rgba(255,255,255,0.35)');
    C2.cv.style.opacity = '1'; grid = new Uint8Array(16 * 12); revealed = false;
  };
  if (mode === 'reveal') { C2 = makeCanvas(sub, false); C2.cv.classList.add('cover'); doReveal(); }
  const scratch = (x0, y0, x1, y1) => {
    if (revealed) return;
    const c2 = C2.c, r = R();
    c2.globalCompositeOperation = 'destination-out'; c2.lineCap = 'round'; c2.lineWidth = r * 2;
    c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.stroke(); c2.beginPath(); c2.arc(x1, y1, r, 0, 6.283); c2.fill();
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20));
    for (let k = 0; k <= steps; k++) {
      const x = x0 + (x1 - x0) * k / steps, y = y0 + (y1 - y0) * k / steps;
      for (let gy = 0; gy < 12; gy++) for (let gx = 0; gx < 16; gx++) { const cx = (gx + 0.5) * S.w / 16, cy = (gy + 0.5) * S.h / 12; if ((cx - x) ** 2 + (cy - y) ** 2 < r * r * 1.4) grid[gy * 16 + gx] = 1; }
    }
    if (Math.random() < 0.15) Snd.blip(rand(700, 1100), 0.05);
    if (grid.reduce((a, v) => a + v, 0) / grid.length > 0.55) {
      revealed = true;
      const [, snd, name] = REVEALS[ri % REVEALS.length];
      sub.tick(function fade(dt) { const o = Math.max(0, parseFloat(C2.cv.style.opacity || '1') - dt * 2.5); C2.cv.style.opacity = String(o); if (!o) return false; });
      Say.say(['Peekaboo!', name + '!']); setTimeout(() => { lastVoice[snd] = 0; speak(snd); }, 1300);
      burst(sub.root, S.w / 2, S.h * 0.47, ['✨', '⭐', '💖'], 10, 220);
      const done = ctx.win();
      if (!done) sub.later(() => { ri++; doReveal(); Say.say('Who is hiding?'); }, 2600);
    }
  };
  const dab = (b, x, y) => {
    if (mode === 'stamp') { drawSprite(c, pick(STAMPS), rand(70, 100), x, y); Snd.blip(rand(600, 900), 0.08); stamps++; ctx.win(); return; }
    if (mode === 'stars') { drawStarOn(c, x, y, rand(14, 26), `hsl(${(b.hue += 35) % 360},90%,60%)`); return; }
    c.fillStyle = strokeCol(b); c.beginPath(); c.arc(x, y, W() / 2, 0, 6.283); c.fill();
  };
  sub.on(sub.root, 'pointerdown', (e) => {
    if (e.target.closest('.palette')) return;
    const p = pos(sub, e);
    hueSeed = (hueSeed + 47) % 360;
    const b = { x: p.x, y: p.y, hue: hueSeed, len: 0, acc: 0 };
    brushes.set(e.pointerId, b);
    if (mode === 'reveal') { scratch(p.x, p.y, p.x, p.y); return; }
    if (mode === 'stamp' && ctx.busy()) return;
    dab(b, p.x, p.y);
    Snd.bell(mtof(pentaMidi(Math.floor((1 - p.y / S.h) * 10), 67)), 0.09);
  });
  sub.on(sub.root, 'pointermove', (e) => {
    const b = brushes.get(e.pointerId); if (!b) return;
    const p = pos(sub, e), len = Math.hypot(p.x - b.x, p.y - b.y);
    if (len < 0.5) return;
    if (mode === 'reveal') { scratch(b.x, b.y, p.x, p.y); b.x = p.x; b.y = p.y; return; }
    if (mode === 'stamp' || mode === 'stars') {
      b.acc += len; const gapLen = mode === 'stamp' ? 110 : 34;
      while (b.acc > gapLen) { b.acc -= gapLen; const k = 1 - b.acc / len; if (mode === 'stamp' && ctx.busy()) break; dab(b, b.x + (p.x - b.x) * k, b.y + (p.y - b.y) * k); }
      b.x = p.x; b.y = p.y; b.len += len; return;
    }
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = strokeCol(b); c.lineWidth = W();
    c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(p.x, p.y); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = W() * 0.22;
    c.beginPath(); c.moveTo(b.x - W() * 0.12, b.y - W() * 0.12); c.lineTo(p.x - W() * 0.12, p.y - W() * 0.12); c.stroke();
    b.hue = (b.hue + len * 0.45) % 360; b.x = p.x; b.y = p.y; b.len += len; b.acc += len;
    if (b.acc > 150) { b.acc = 0; Snd.bell(mtof(pentaMidi(Math.floor((1 - p.y / S.h) * 10), 67)), 0.07); }
  });
  const end = (e) => {
    const b = brushes.get(e.pointerId); brushes.delete(e.pointerId);
    if (!b || mode === 'reveal' || mode === 'stamp') return;
    if (b.len > 220 && !ctx.busy()) { ctx.win(); Snd.sparkle(); } // each good stroke counts
  };
  sub.on(sub.root, 'pointerup', end); sub.on(sub.root, 'pointercancel', end);
  if (mode === 'free' || mode === 'page') {
    const pal = el('div', 'palette', sub.root);
    const items = [{ k: null, cls: 'sw rainbow', say: 'Rainbow!' }, ...['red', 'orange', 'yellow', 'green', 'blue', 'purple'].map((n) => ({ k: COLORS[n], say: cap(n) + '!' })), { wipe: true, icon: '🧽', say: 'All clean!' }];
    const nodes = items.map((it) => {
      const b = el('div', it.cls || 'sw', pal); if (it.k) b.style.background = it.k; if (it.icon) el('span', '', b, it.icon);
      const m = sub.mover(b);
      sub.on(b, 'pointerdown', (e) => {
        e.stopPropagation(); m.press(0.82); setTimeout(() => m.release(), 120); Snd.blip(760, 0.1); Say.say(it.say);
        if (it.wipe) { Snd.whoosh(); clearAll(); return; }
        color = it.k; nodes.forEach((n) => n.classList.toggle('sel', n === b));
      });
      return b;
    });
    nodes[0].classList.add('sel');
  }
}
function Paint(env) {
  env.root.className = 'screen game paint';
  playChapters(env, [
    { goal: 5, intro: "Let's paint!", start(ctx) { paintBoard(ctx.sub, ctx, 'free', null); } },
    { goal: 5, intro: 'Colour me in!', start(ctx) { paintBoard(ctx.sub, ctx, 'page', pick(['heart', 'sun', 'fish'])); } },
    { goal: 2, intro: 'Who is hiding?', start(ctx) { paintBoard(ctx.sub, ctx, 'reveal', null); } },
    { goal: 8, intro: 'Stickers!', start(ctx) { paintBoard(ctx.sub, ctx, 'stamp', null); } },
    { goal: 5, intro: 'Colour me in!', start(ctx) { paintBoard(ctx.sub, ctx, 'page', pick(['star', 'house', 'flower'])); } },
  ]);
}

/* ═══════════════════ XYLOPHONE — free play, then 4 songs (any bar plays the next note) ═══════════════════ */
function xyloBoard(sub, ctx, song) {
  sub.root.classList.add('xylo');
  addScene(sub, 'dusk');
  const row = el('div', 'xrow', sub.root);
  const rail1 = el('div', 'xrails', sub.root), rail2 = el('div', 'xrails', sub.root);
  const bird = el('div', 'xbird', sub.root, '🐤'); const bm = sub.mover(bird);
  const colors = ['#ff4d4d', '#ff8c1a', '#ffd21a', '#5ccf4a', '#22b8cf', '#3d7bff', '#8f5cff', '#e05cd6'];
  const notes = [60, 62, 64, 65, 67, 69, 71, 72];
  let step = 0, finale = false;
  const ok = gate();
  const bars = colors.map((col, i) => {
    const b = el('div', 'bar', row); b.style.setProperty('--c', col); b.style.height = (96 - i * 5) + '%';
    const ani = el('div', 'xani', b, ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐵', '🐥'][i]);
    const am = sub.mover(ani), m = sub.mover(b); let lt = 0;
    const bar = { b, m, i };
    bar.hit = () => {
      m.s.cfg(1, 0.12); m.s.t = 0.95; m.kick(); m.y.cfg(0.5, 0.35); m.y.vel += 260; m.kick();
      Snd.xylo(mtof(notes[i] + 12)); am.jump(46); am.wiggle(8);
      b.classList.add('lit'); clearTimeout(lt); lt = setTimeout(() => { b.classList.remove('lit'); m.release(); }, 150);
      const p = centerOf(b, sub); burst(sub.root, p.x, p.y - b.clientHeight * 0.3, ['🎵', '🎶'], 2, 120);
    };
    return bar;
  });
  const target = () => (song ? bars[song.notes[step]] : null);
  const showTarget = () => {
    bars.forEach((x) => x.b.classList.remove('target'));
    const t = target(); if (!t || finale) { bird.style.opacity = song ? '1' : '0'; return; }
    t.b.classList.add('target');
    const p = centerOf(t.b, sub); bm.x.cfg(0.75, 0.4); bm.y.cfg(0.75, 0.4); bm.x.t = p.x - 32; bm.y.t = p.y - p.h / 2 - 120; bm.kick(); bm.squash(0.3);
  };
  const place = () => { const r = row.getBoundingClientRect(), rr = sub.root.getBoundingClientRect(), top = r.top - rr.top, h = r.height; rail1.style.top = (top + h * 0.2) + 'px'; rail2.style.top = (top + h * 0.78) + 'px'; showTarget(); };
  requestAnimationFrame(() => { place(); const t = target(); if (t) { const p = centerOf(t.b, sub); bm.x.snap(p.x - 32); bm.y.snap(p.y - p.h / 2 - 120); bm.apply(); } });
  sub.on(window, 'resize', () => requestAnimationFrame(place));
  const tap = (bar) => {
    if (!song) { bar.hit(); if (!ctx.busy() && ok(220)) ctx.win(colors[bar.i]); return; }
    if (finale || ctx.busy()) { bar.hit(); return; }
    const t = target(); if (bar !== t) { bar.m.s.cfg(1, 0.12); bar.m.s.t = 0.96; bar.m.kick(); setTimeout(() => bar.m.release(), 120); }
    t.hit(); step++;
    if (step >= song.notes.length) { // replay the whole song as a reward, then the chapter completes
      finale = true; showTarget();
      song.notes.forEach((n, k) => sub.later(() => bars[n].hit(), 380 * k + 400));
      sub.later(() => { for (let k = 0; k < song.notes.length; k++) ctx.win(colors[song.notes[k]]); }, 380 * song.notes.length + 600);
      return;
    }
    if (ctx.hud.count < ctx.hud.goal - 1) ctx.win(colors[t.i]);
    showTarget();
  };
  const over = new Map();
  const barAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const b = t && t.closest ? t.closest('.bar') : null; return b && bars.find((x) => x.b === b); };
  sub.on(sub.root, 'pointerdown', (e) => { const b = barAt(e); over.set(e.pointerId, b); if (b) tap(b); });
  sub.on(sub.root, 'pointermove', (e) => { if (!over.has(e.pointerId)) return; const b = barAt(e); if (b && b !== over.get(e.pointerId)) tap(b); over.set(e.pointerId, b); });
  const end = (e) => over.delete(e.pointerId);
  sub.on(sub.root, 'pointerup', end); sub.on(sub.root, 'pointercancel', end);
}
function Xylophone(env) {
  env.root.className = 'screen game xylo';
  const songCh = (i) => ({ goal: SONGS[i].notes.length, intro: `Let's play ${SONGS[i].name}!`, start(ctx) { xyloBoard(ctx.sub, ctx, SONGS[i]); } });
  playChapters(env, [
    { goal: 12, intro: "Let's make music!", start(ctx) { xyloBoard(ctx.sub, ctx, null); } },
    songCh(0), songCh(1), songCh(2), songCh(4),
  ]);
}

/* ═══════════════════ PUZZLE — 2 → 3 → 4 → 6 → 4 pieces ═══════════════════ */
let puzzlePic = 0;
function puzzleBoard(sub, ctx, cols, rows) {
  sub.root.classList.add('puzzle');
  addScene(sub, 'meadow');
  const frame = el('div', 'pframe', sub.root);
  const ghost = el('canvas', 'pghost', frame), full = el('canvas', 'pfull', frame);
  const fm = sub.mover(full, { o: 0 });
  const pic = PUZZLES[puzzlePic++ % PUZZLES.length];
  let P = 300, fx = 0, fy = 0;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const render = (size) => {
    const cv = document.createElement('canvas'), d = dpr(); cv.width = cv.height = Math.round(size * d);
    const c = cv.getContext('2d'); c.scale(d, d);
    const g = c.createLinearGradient(0, 0, size, size); g.addColorStop(0, pic.bg[0]); g.addColorStop(1, pic.bg[1]);
    c.fillStyle = g; c.fillRect(0, 0, size, size);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(((i * 137) % 100) / 100 * size, ((i * 71) % 100) / 100 * size, size * (0.04 + (i % 3) * 0.02), 0, 6.283); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size * 0.72}px ${EMOJI_FONT}`; c.fillText(pic.ch, size / 2, size * 0.54);
    return cv;
  };
  const pieces = [];
  for (let r = 0; r < rows; r++) for (let ci = 0; ci < cols; ci++) { const cv = el('canvas', 'piece', sub.root); pieces.push({ cv, r, c: ci, m: sub.mover(cv, { s: 0 }), placed: false, dragging: false, home: null, target: null }); }
  const layout = () => {
    const W = sub.root.clientWidth, H = sub.root.clientHeight, portrait = H > W;
    P = Math.min(portrait ? W * 0.66 : H * 0.6, portrait ? H * 0.4 : W * 0.38, 440);
    fx = portrait ? (W - P) / 2 : W * 0.08; fy = portrait ? Math.max(90, H * 0.1) : (H - P) / 2 + 20;
    Object.assign(frame.style, { left: fx + 'px', top: fy + 'px', width: P + 'px', height: P + 'px' });
    const d = dpr();
    for (const cv of [ghost, full]) { cv.width = cv.height = Math.round(P * d); cv.style.width = cv.style.height = P + 'px'; }
    const src = render(P);
    const gc = ghost.getContext('2d'); gc.clearRect(0, 0, ghost.width, ghost.height); gc.globalAlpha = 0.22; gc.filter = 'grayscale(1)'; gc.drawImage(src, 0, 0);
    gc.globalAlpha = 1; gc.filter = 'none'; gc.strokeStyle = 'rgba(255,255,255,0.9)'; gc.lineWidth = 3 * d; gc.setLineDash([10 * d, 8 * d]);
    for (let i = 1; i < cols; i++) { gc.beginPath(); gc.moveTo(ghost.width * i / cols, 0); gc.lineTo(ghost.width * i / cols, ghost.height); gc.stroke(); }
    for (let j = 1; j < rows; j++) { gc.beginPath(); gc.moveTo(0, ghost.height * j / rows); gc.lineTo(ghost.width, ghost.height * j / rows); gc.stroke(); }
    full.getContext('2d').drawImage(src, 0, 0);
    const pw = P / cols, ph = P / rows;
    const ax = portrait ? 0 : fx + P + 24, ay = portrait ? fy + P + 24 : 70, aw = portrait ? W : W - ax - 12, ah = H - ay - 12;
    const spots = [];
    for (let r = 0; r < rows; r++) for (let ci = 0; ci < cols; ci++) spots.push({ x: clamp(ax + aw * (ci + 0.5) / cols - pw / 2 + rand(-12, 12), 6, W - pw - 6), y: clamp(ay + ah * (r + 0.5) / rows - ph / 2 + rand(-12, 12), 60, H - ph - 6) });
    const sp = shuffle(spots);
    pieces.forEach((pc, k) => {
      pc.cv.width = Math.round(pw * d); pc.cv.height = Math.round(ph * d); pc.cv.style.width = pw + 'px'; pc.cv.style.height = ph + 'px';
      const c = pc.cv.getContext('2d'); c.drawImage(src, pc.c * pw * d, pc.r * ph * d, pw * d, ph * d, 0, 0, pw * d, ph * d);
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 5 * d; c.strokeRect(0, 0, pc.cv.width, pc.cv.height);
      pc.target = { x: fx + pc.c * pw, y: fy + pc.r * ph }; pc.home = sp[k];
      if (pc.placed) { pc.m.x.snap(pc.target.x); pc.m.y.snap(pc.target.y); } else if (!pc.dragging) { pc.m.x.snap(pc.home.x); pc.m.y.snap(pc.home.y); }
      pc.m.apply();
    });
  };
  layout();
  pieces.forEach((pc, i) => sub.later(() => { pc.m.s.cfg(0.5, 0.45); pc.m.s.t = 1; pc.m.kick(); Snd.hop(); }, 120 * i));
  sub.on(window, 'resize', () => requestAnimationFrame(layout));
  const snapR = () => Math.max(P / cols, P / rows) * 0.85;
  makeDrag(sub, {
    find: (e) => { const pc = pieces.find((x) => x.cv === e.target); return pc && !pc.placed ? pc : null; },
    onStart: (pc, p, d) => { d.ox = p.x - pc.m.x.v; d.oy = p.y - pc.m.y.v; pc.cv.classList.add('drag'); pc.m.s.cfg(0.6, 0.25); pc.m.s.t = 1.08; pc.m.kick(); Snd.blip(720, 0.12); },
    onMove: (pc, p, d) => { pc.m.x.snap(p.x - d.ox); pc.m.y.snap(p.y - d.oy); pc.m.apply(); },
    onEnd: (pc, { tap, vx, vy }) => {
      pc.cv.classList.remove('drag'); pc.m.s.cfg(0.6, 0.3); pc.m.s.t = 1;
      if (tap) { pc.m.jump(30); pc.m.wiggle(6); Snd.hop(); pc.m.kick(); frame.classList.add('glow'); setTimeout(() => frame.classList.remove('glow'), 800); return; }
      const cx = pc.m.x.v + P / cols / 2, cy = pc.m.y.v + P / rows / 2;
      const over = cx > fx - 40 && cx < fx + P + 40 && cy > fy - 40 && cy < fy + P + 40;
      if (over || Math.hypot(pc.target.x - pc.m.x.v, pc.target.y - pc.m.y.v) < snapR()) {
        pc.placed = true; pc.cv.classList.add('in');
        pc.m.x.cfg(0.85, 0.32); pc.m.y.cfg(0.85, 0.32); pc.m.x.t = pc.target.x; pc.m.y.t = pc.target.y; pc.m.x.vel = vx * 0.4; pc.m.y.vel = vy * 0.4; pc.m.kick();
        Snd.thunk(); setTimeout(() => Snd.bell(mtof(pentaMidi(ctx.hud.count + 5, 60)), 0.18), 90);
        if (pieces.every((x) => x.placed)) {
          sub.later(() => { fm.o.cfg(1, 0.3); fm.o.t = 1; fm.kick(); pieces.forEach((x) => { x.m.o.t = 0; x.m.kick(); }); fm.s.cfg(0.4, 0.5); fm.s.vel += 6; fm.wiggle(10); fm.kick(); hello(pic.name, pic.v); }, 400);
          sub.later(() => ctx.win(), 1500);
        } else ctx.win();
      } else { pc.m.x.cfg(0.7, 0.45); pc.m.y.cfg(0.7, 0.45); pc.m.x.t = pc.home.x; pc.m.y.t = pc.home.y; pc.m.x.vel = vx; pc.m.y.vel = vy; pc.m.kick(); }
    },
  });
  makeHint(sub, () => { const pc = pieces.find((x) => !x.placed && !x.dragging); return pc && { x: pc.m.x.v + P / cols / 2, y: pc.m.y.v + P / rows / 2 + 20 }; });
}
function Puzzle(env) {
  env.root.className = 'screen game puzzle';
  const ch = (c, r, intro) => ({ goal: c * r, intro, start(ctx) { puzzleBoard(ctx.sub, ctx, c, r); } });
  playChapters(env, [ch(2, 1, "Let's make a picture!"), ch(3, 1, 'More pieces!'), ch(2, 2, 'More pieces!'), ch(3, 2, 'More pieces!'), ch(2, 2, 'Another one!')]);
}

/* ═══════════════════ Balloon engine (canvas) ═══════════════════ */
function balloonField(sub, o = {}) {
  addScene(sub, 'sky');
  const S = makeCanvas(sub), c = S.c;
  const F = { S, balloons: [], bits: [], chutes: [] };
  const speed = o.speed || 1;
  F.spawn = (y) => {
    const k = Object.assign({ col: pick(BALLOON_COLS) }, o.kinds ? o.kinds() : {});
    const r = clamp(Math.min(S.w, S.h) * 0.075, 46, 80);
    F.balloons.push({ x: rand(r, S.w - r), y: y ?? S.h + r * 2, r, col: k.col, label: k.label, rider: k.rider, data: k.data, ph: rand(0, 6.28), vy: rand(55, 85) * speed, sway: rand(10, 24) });
  };
  for (let i = 0; i < 6; i++) F.spawn(rand(S.h * 0.3, S.h));
  let acc = 0;
  const popAt = (x, y) => {
    for (let i = F.balloons.length - 1; i >= 0; i--) {
      const b = F.balloons[i];
      if (Math.hypot((b.drawX ?? b.x) - x, b.y - y) > b.r * 1.25 + 24) continue;
      F.balloons.splice(i, 1); Snd.balloon();
      for (let k = 0; k < 14; k++) { const a = rand(0, 6.283), sp = rand(100, 280); F.bits.push({ x: b.drawX ?? b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, col: COLORS[b.col], w: rand(8, 16) }); }
      if (b.rider) F.chutes.push({ ch: b.rider[0], x: b.drawX ?? b.x, y: b.y + b.r, ph: rand(0, 6), col: COLORS[b.col] });
      b.x = b.drawX ?? b.x;
      if (o.onPop) o.onPop(b);
      return true;
    }
    return false;
  };
  sub.on(sub.root, 'pointerdown', (e) => { const p = pos(sub, e); if (!popAt(p.x, p.y)) Snd.blip(rand(500, 700), 0.08); });
  sub.tick((dt, t) => {
    acc += dt;
    if (acc > 0.8 / speed && F.balloons.length < (o.max || 10)) { acc = 0; F.spawn(); }
    c.clearRect(0, 0, S.w, S.h);
    for (let i = F.balloons.length - 1; i >= 0; i--) {
      const b = F.balloons[i];
      b.y -= b.vy * dt; const x = b.x + Math.sin(t * 1.1 + b.ph) * b.sway; b.drawX = x;
      if (b.y < -b.r * 3) { F.balloons.splice(i, 1); continue; }
      c.strokeStyle = 'rgba(80,60,90,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, b.y + b.r * 1.15);
      c.bezierCurveTo(x + 12, b.y + b.r * 1.6, x - 12, b.y + b.r * 2.0, x + 4, b.y + b.r * 2.5); c.stroke();
      if (b.rider) drawSprite(c, b.rider[0], b.r * 0.9, x + 4, b.y + b.r * 2.7);
      const spr = balloonSprite(COLORS[b.col]), k = b.r / 60;
      c.drawImage(spr, x - (spr.width / 2) * k, b.y - (60 * 1.18 + 6) * k, spr.width * k, spr.height * k);
      if (b.label) { c.font = `900 ${Math.round(b.r * 1.1)}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = b.r * 0.12; c.strokeStyle = '#fff'; c.fillStyle = COLORS[b.col]; c.strokeText(b.label, x, b.y); c.fillStyle = '#fff'; c.fillText(b.label, x, b.y); }
      if (o.ring && o.ring(b)) { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, b.y, b.r + 6, b.r * 1.18 + 6, 0, 0, 6.283); c.stroke(); }
    }
    for (let i = F.chutes.length - 1; i >= 0; i--) {
      const p = F.chutes[i]; p.y += 70 * dt; const x = p.x + Math.sin(t * 1.5 + p.ph) * 30;
      if (p.y > S.h + 80) { F.chutes.splice(i, 1); continue; }
      c.fillStyle = p.col; c.beginPath(); c.arc(x, p.y - 90, 75, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(x - 22, p.y - 110, 20, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(80,60,90,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 72, p.y - 90); c.lineTo(x - 14, p.y - 25); c.moveTo(x + 72, p.y - 90); c.lineTo(x + 14, p.y - 25); c.stroke();
      drawSprite(c, p.ch, 92, x, p.y);
    }
    for (let i = F.bits.length - 1; i >= 0; i--) { const p = F.bits[i]; p.life -= dt; if (p.life <= 0) { F.bits.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.col; c.fillRect(p.x, p.y, p.w, p.w * 0.6); c.globalAlpha = 1; }
  });
  return F;
}
function Balloons(env) {
  env.root.className = 'screen game';
  const hunt = (pick4) => ({
    goal: 6, intro: (l) => `Pop the ${pick4[l % pick4.length]} balloons!`,
    start(ctx) {
      const target = pick4[ctx.loop % pick4.length], ok = gate();
      const want = el('div', 'want', ctx.sub.root);
      want.innerHTML = `<svg viewBox="0 0 60 80"><path d="M30 4 C48 4 56 20 56 32 C56 50 40 62 30 64 C20 62 4 50 4 32 C4 20 12 4 30 4Z" fill="${COLORS[target]}"/><ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity="0.45"/></svg>`;
      balloonField(ctx.sub, {
        kinds: () => ({ col: Math.random() < 0.45 ? target : pick(BALLOON_COLS) }), ring: (b) => b.col === target && !reduced(),
        onPop(b) { if (ctx.busy()) return; if (b.col === target && ok(650)) { ctx.win(COLORS[target]); Say.say([cap(target) + '!', NUM_WORDS[ctx.hud.count] + '!']); bigNumber(ctx.sub, ctx.hud.count, b.x, b.y, COLORS[target]); } else if (b.col !== target) Say.say(cap(b.col) + '!', { polite: true }); },
      });
    },
  });
  playChapters(env, [
    { goal: 8, intro: 'Pop the balloons!', start(ctx) { const ok = gate(); balloonField(ctx.sub, { onPop(b) { Say.say(cap(b.col) + '!', { polite: true }); if (!ctx.busy() && ok(450)) ctx.win(COLORS[b.col]); } }); } },
    hunt(['red', 'blue', 'yellow', 'green']),
    { goal: 6, intro: 'Pop the balloons to free the animals!', start(ctx) {
      balloonField(ctx.sub, { max: 8, kinds: () => (Math.random() < 0.6 ? { rider: pick(SOUND_ANIMALS) } : {}),
        onPop(b) { if (b.rider) { hello(b.rider[2], b.rider[1], 200); if (!ctx.busy()) ctx.win(COLORS[b.col]); } else Say.say(cap(b.col) + '!', { polite: true }); } });
    } },
    { goal: 10, intro: 'Count to ten!', start(ctx) { const ok = gate(); balloonField(ctx.sub, { speed: 1.2, onPop(b) { if (ctx.busy() || !ok(700)) return; ctx.win(COLORS[b.col]); const k = ctx.hud.count; Say.say(NUM_WORDS[k] + '!'); bigNumber(ctx.sub, k, b.x, b.y, COLORS[b.col]); } }); } },
    hunt(['pink', 'orange', 'purple', 'green']),
  ]);
}

/* ═══════════════════ KEYS — 4 chapters ═══════════════════ */
function keyGrid(sub, cols, rows, cells, onHit) {
  sub.root.classList.add('keys');
  const grid = el('div', 'kgrid', sub.root);
  grid.style.setProperty('--kc', cols); grid.style.setProperty('--kr', rows);
  const keys = cells.map((cell, i) => {
    const k = el('div', 'key' + (cell.emoji ? ' big' : ''), grid);
    k.style.setProperty('--c', cell.col);
    if (cell.emoji) el('span', 'kemo', k, cell.emoji); else el('i', ['', 'sq', 'st', 'hr'][i % 4], k);
    const m = sub.mover(k); let lt = 0;
    const key = { k, m, i, cell };
    key.flash = () => { m.press(0.86); [() => m.wiggle(10), () => m.spin(), () => m.jump(30), () => m.pulse(0.35)][(i * 7) % 4](); k.classList.add('lit'); clearTimeout(lt); lt = setTimeout(() => { k.classList.remove('lit'); m.release(); }, 160); };
    return key;
  });
  const over = new Map();
  const keyAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const k = t && t.closest ? t.closest('.key') : null; return k && keys.find((x) => x.k === k); };
  const hit = (key) => { key.flash(); onHit(key); };
  sub.on(sub.root, 'pointerdown', (e) => { const k = keyAt(e); over.set(e.pointerId, k); if (k) hit(k); });
  sub.on(sub.root, 'pointermove', (e) => { if (!over.has(e.pointerId)) return; const k = keyAt(e); if (k && k !== over.get(e.pointerId)) hit(k); over.set(e.pointerId, k); });
  const end = (e) => over.delete(e.pointerId);
  sub.on(sub.root, 'pointerup', end); sub.on(sub.root, 'pointercancel', end);
  return keys;
}
function Keys(env) {
  env.root.className = 'screen game keys';
  const timbres = ['bell', 'marimba', 'pluck', 'boop'];
  const music = (i) => { Snd[timbres[Math.floor(i / 6) % 4]](mtof(pentaMidi(23 - i, 55))); };
  const rainbowCells = () => Array.from({ length: 24 }, (_, i) => ({ col: KEY_THEMES[0][(i * 3 + Math.floor(i / 6)) % 8] }));
  const mash = { goal: 12, intro: "Let's make music!", start(ctx) {
    const ok = gate();
    keyGrid(ctx.sub, 6, 4, rainbowCells(), (key) => {
      music(key.i); const p = centerOf(key.k, ctx.sub);
      burst(ctx.sub.root, p.x, p.y, [KEY_POPS[key.i % KEY_POPS.length]], 1, 150);
      if (!ctx.busy() && ok(300)) ctx.win(key.cell.col);
    });
  } };
  const starKey = { goal: 5, intro: 'Find the sparkly star!', start(ctx) {
    let star = null;
    const keys = keyGrid(ctx.sub, 6, 4, rainbowCells(), (key) => {
      music(key.i); const p = centerOf(key.k, ctx.sub);
      if (key === star) { burst(ctx.sub.root, p.x, p.y, ['⭐', '🌟', '✨', '💖'], 10, 180); Snd.sparkle(); Say.say(pick(['Star!', 'Yay!', 'Sparkle!']), { polite: true }); if (!ctx.busy()) { ctx.win('#ffc53d'); move(); } }
      else burst(ctx.sub.root, p.x, p.y, ['✨'], 1, 90);
    });
    const move = () => { if (star) star.k.classList.remove('star'); star = pick(keys.filter((x) => x !== star)); star.k.classList.add('star'); };
    move(); ctx.sub.every(move, Math.max(2500, 4500 - ctx.loop * 600));
    makeHint(ctx.sub, () => star && centerOf(star.k, ctx.sub), 7000);
  } };
  const animalKeys = { goal: 8, intro: 'Tap the animals!', start(ctx) {
    const list = shuffle(SOUND_ANIMALS).slice(0, 12);
    const got = new Set();
    keyGrid(ctx.sub, 4, 3, list.map((a, i) => ({ col: KEY_THEMES[1][i % 8], emoji: a[0], a })), (key) => {
      const [, snd, name] = key.cell.a; hello(name, snd);
      if (!got.has(key.i) && !ctx.busy()) { got.add(key.i); ctx.win(key.cell.col); }
    });
  } };
  const colourKeys = { goal: 5, intro: null, start(ctx) {
    const names = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'teal'];
    let target = null; const ok = gate();
    const ask = () => { target = pick(names.filter((n) => n !== target)); Say.say(`Tap the ${target} key!`, { delay: 300 }); };
    const pics = { red: '🍎', orange: '🍊', yellow: '🍌', green: '🐸', blue: '🐳', purple: '🍇', pink: '🌸', teal: '🐬' };
    const keys = keyGrid(ctx.sub, 4, 2, shuffle(names).map((n) => ({ col: COLORS[n], n, emoji: pics[n] })), (key) => {
      if (ctx.busy()) return;
      if (key.cell.n === target && ok(500)) { Snd.chime(); const p = centerOf(key.k, ctx.sub); burst(ctx.sub.root, p.x, p.y, ['⭐', '✨', '💖'], 8, 160); Say.say(['Yay!', cap(target) + '!']); const done = ctx.win(key.cell.col); if (!done) ctx.sub.later(ask, 1300); }
      else if (key.cell.n !== target) Say.say(cap(key.cell.n) + '!', { polite: true });
    });
    ask();
    makeHint(ctx.sub, () => { const k = keys.find((x) => x.cell.n === target); return k && centerOf(k.k, ctx.sub); }, 8000);
  } };
  playChapters(env, [mash, starKey, animalKeys, colourKeys]);
}

/* ═══════════════════ FIREWORKS — 4 chapters ═══════════════════ */
function fireSky(sub, ctx, o = {}) {
  const S = makeCanvas(sub), c = S.c;
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.8, 2.2) }));
  const rockets = [], parts = [];
  const PAL = [['Pink', '#ff5d8f', '#ffd1e0'], ['Yellow', '#ffd93d', '#fff6c2'], ['Green', '#6bcb77', '#d4ffd9'], ['Blue', '#4dc3ff', '#d6f3ff'], ['Purple', '#b18cff', '#efe6ff'], ['Orange', '#ff9f43', '#ffe4c7'], ['Red', '#ff4d5e', '#ffd0d4']];
  const shapePt = (kind, a) => {
    if (kind === 'heart') return [16 * Math.sin(a) ** 3 / 16, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
    if (kind === 'star') { const k = Math.floor(a / (Math.PI / 5)), f = (a % (Math.PI / 5)) / (Math.PI / 5), r0 = k % 2 ? 0.45 : 1, r1 = k % 2 ? 1 : 0.45, r = r0 + (r1 - r0) * f; return [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r]; }
    return [Math.cos(a), Math.sin(a)];
  };
  const explode = (x, y, counted) => {
    const [name, a, b] = pick(PAL);
    let n = reduced() ? 30 : 56; if (parts.length > 600) n = 18;
    const kind = pick(o.kinds || ['burst', 'ring']);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 6.283; let vx, vy;
      if (kind === 'burst') { const sp = rand(60, 300); vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; } else { const [px, py] = shapePt(kind, ang); vx = px * 250; vy = py * 250; }
      parts.push({ x, y, px: x, py: y, vx, vy, life: rand(1.2, 1.8), max: 1.8, col: Math.random() < 0.7 ? a : b, r: rand(2.5, 4.5), g: kind === 'burst' ? 90 : 40 });
    }
    Snd.boom(); Snd.crackle();
    if (counted && o.onBurst) o.onBurst(name, a, x, y);
  };
  const launch = (x, y, counted) => { const sx = clamp(x + rand(-60, 60), 20, S.w - 20); rockets.push({ sx, sy: S.h + 10, tx: x, ty: y, t: 0, dur: rand(0.42, 0.55), x: sx, y: S.h, counted }); Snd.whistle(); };
  sub.on(sub.root, 'pointerdown', (e) => {
    const p = pos(sub, e);
    if (rockets.length > 14) return;
    launch(p.x, p.y, true);
    if (o.multi) { launch(clamp(p.x - 160, 40, S.w - 40), clamp(p.y + rand(-60, 60), 60, S.h * 0.7), false); launch(clamp(p.x + 160, 40, S.w - 40), clamp(p.y + rand(-60, 60), 60, S.h * 0.7), false); }
  });
  const sky = makeLayer(S, (cc, w, h) => {
    const g = cc.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b0a2a'); g.addColorStop(1, '#2b1d5c'); cc.fillStyle = g; cc.fillRect(0, 0, w, h);
    for (const st of stars) { cc.globalAlpha = 0.4 + 0.5 * Math.random(); cc.fillStyle = '#fff'; cc.beginPath(); cc.arc(st.x * w, st.y * h, st.r, 0, 6.283); cc.fill(); }
    cc.globalAlpha = 1; cc.fillStyle = '#fff6d6'; cc.beginPath(); cc.arc(w * 0.86, h * 0.16, 38, 0, 6.283); cc.fill();
    cc.fillStyle = '#16113a'; cc.beginPath(); cc.arc(w * 0.86 + 16, h * 0.16 - 10, 36, 0, 6.283); cc.fill();
    cc.fillStyle = '#160f35'; cc.beginPath(); cc.moveTo(0, h); for (let x = 0; x <= w; x += 30) cc.lineTo(x, h * 0.9 - Math.sin(x * 0.006) * h * 0.04 - Math.sin(x * 0.017) * 12); cc.lineTo(w, h); cc.fill();
  });
  sub.tick((dt) => {
    c.globalCompositeOperation = 'source-over'; sky();
    c.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.t += dt; const k = Math.min(1, r.t / r.dur), e = 1 - (1 - k) * (1 - k);
      const nx = r.sx + (r.tx - r.sx) * e, ny = r.sy + (r.ty - r.sy) * e;
      c.strokeStyle = 'rgba(255,230,180,0.8)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(nx, ny); c.stroke();
      r.x = nx; r.y = ny; if (k >= 1) { rockets.splice(i, 1); explode(r.tx, r.ty, r.counted); }
    }
    const drag = Math.pow(0.12, dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y; p.vx *= drag; p.vy = p.vy * drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, p.life / p.max * 1.6); c.strokeStyle = p.col; c.lineWidth = p.r * 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.px - p.vx * 0.03, p.py - p.vy * 0.03); c.lineTo(p.x, p.y); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });
}
function Fireworks(env) {
  env.root.className = 'screen game';
  playChapters(env, [
    { goal: 10, intro: 'Tap the sky!', start(ctx) { fireSky(ctx.sub, ctx, { onBurst(name, col) { Say.say(name + '!', { polite: true }); if (!ctx.busy()) ctx.win(col); } }); } },
    { goal: 8, intro: 'Look, hearts and stars!', start(ctx) { fireSky(ctx.sub, ctx, { kinds: ['heart', 'star', 'heart', 'star', 'burst'], onBurst(name, col) { if (!ctx.busy()) ctx.win(col); } }); } },
    { goal: 10, intro: 'Count to ten!', start(ctx) { const ok = gate(); fireSky(ctx.sub, ctx, { onBurst(name, col, x, y) { if (ctx.busy() || !ok(600)) return; ctx.win(col); const k = ctx.hud.count; Say.say(NUM_WORDS[k] + '!'); bigNumber(ctx.sub, k, x, y, col); } }); } },
    { goal: 6, intro: 'Big fireworks!', start(ctx) { fireSky(ctx.sub, ctx, { multi: true, kinds: ['burst', 'ring', 'heart', 'star'], onBurst(name, col) { if (!ctx.busy()) ctx.win(col); } }); } },
  ]);
}
