/* Zoey's Games — deep rebuilds, part 1: Bubbles, Animals, Peekaboo (each = several chapters). */
'use strict';

const CNAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
const HUES = { red: 0, orange: 30, yellow: 55, green: 125, blue: 215, purple: 275, pink: 325 };
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const SOUND_ANIMALS = [['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🐮', 'cow', 'Cow'], ['🐷', 'pig', 'Pig'], ['🦆', 'duck', 'Duck'],
  ['🐑', 'sheep', 'Sheep'], ['🐴', 'horse', 'Horse'], ['🐸', 'frog', 'Frog'], ['🐥', 'chick', 'Chick'], ['🦁', 'lion', 'Lion'],
  ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🦉', 'owl', 'Owl'], ['🐓', 'rooster', 'Rooster'], ['🐝', 'bee', 'Bee']];
function hello(name, snd, delay = 0) { Say.say(name + '!', { delay }); if (snd) setTimeout(() => { lastVoice[snd] = 0; speak(snd); }, delay + 650); }
const gate = () => { let t = 0; return (ms = 650) => { const n = performance.now(); if (n - t < ms) return false; t = n; return true; }; };

/* ═══════════════════ Bubble engine (canvas), shared by the bubble chapters ═══════════════════ */
function bubbleField(sub, o = {}) {
  const S = makeCanvas(sub), c = S.c;
  const F = { S, bubbles: [], bits: [], speed: o.speed || 1, max: o.max || 14, extra: null };
  const bg = makeLayer(S, (cc, w, h) => {
    const g = cc.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9fdcff'); g.addColorStop(0.6, '#d8f1ff'); g.addColorStop(1, '#ffe3f1');
    cc.fillStyle = g; cc.fillRect(0, 0, w, h);
    cc.globalAlpha = 0.12; cc.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { const x = (i / 5) * w; cc.beginPath(); cc.moveTo(x, 0); cc.lineTo(x + 70, 0); cc.lineTo(x + 220, h); cc.lineTo(x + 120, h); cc.fill(); }
    if (o.ground) { cc.globalAlpha = 1; cc.fillStyle = '#a6e07a'; cc.beginPath(); cc.moveTo(0, h * 0.86); cc.quadraticCurveTo(w / 2, h * 0.8, w, h * 0.86); cc.lineTo(w, h); cc.lineTo(0, h); cc.fill(); }
  });
  F.spawn = (x, y, extra = {}) => {
    if (F.bubbles.length >= F.max + 6) return null;
    const k = Object.assign({}, o.kinds ? o.kinds() : {}, extra);
    const b = { x, y, r: k.r || rand(48, 84), hue: k.hue ?? rand(0, 360), strong: !!k.strong, face: k.face || null, gold: !!k.gold, data: k.data,
      ph: rand(0, 6.28), vy: (k.vy ?? rand(40, 75)) * F.speed, grow: k.grow ?? 1, holding: null, label: k.label || null, labelCol: k.labelCol };
    F.bubbles.push(b); return b;
  };
  for (let i = 0; i < (o.initial ?? 8); i++) F.spawn(rand(60, S.w - 60), rand(S.h * 0.3, S.h + 60));
  F.burstAt = (b) => {
    const n = reduced() ? 6 : 14, hue = b.gold ? 48 : b.hue;
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; F.bits.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * rand(80, 240), vy: Math.sin(a) * rand(80, 240), life: 0.5, hue }); }
    F.bits.push({ ring: true, x: b.x, y: b.y, r: b.r, life: 0.35, hue });
  };
  F.popAt = (x, y) => {
    let hit = false;
    for (let i = F.bubbles.length - 1; i >= 0; i--) {
      const b = F.bubbles[i];
      if (b.holding != null) continue;
      const R = b.r * b.grow + 30;
      if ((b.x - x) ** 2 + (b.y - y) ** 2 >= R * R) continue;
      F.bubbles.splice(i, 1); hit = true;
      F.burstAt(b); Snd.pop(b.r / 55);
      if (o.onPop) o.onPop(b);
    }
    return hit;
  };
  const live = new Map();
  sub.on(sub.root, 'pointerdown', (e) => {
    const p = pos(sub, e); live.set(e.pointerId, p);
    if (F.popAt(p.x, p.y)) return;
    if (o.onEmpty) o.onEmpty(p, e.pointerId);
    else { F.spawn(p.x, p.y, { grow: 0.2, r: rand(44, 70) }); Snd.blip(rand(500, 800), 0.1); }
  });
  sub.on(sub.root, 'pointermove', (e) => {
    if (!live.has(e.pointerId)) return;
    const p = pos(sub, e);
    if (o.onMove) o.onMove(p, e.pointerId);
    if (!o.noSwipe) F.popAt(p.x, p.y);
  });
  const end = (e) => { live.delete(e.pointerId); if (o.onUp) o.onUp(e.pointerId); };
  sub.on(sub.root, 'pointerup', end); sub.on(sub.root, 'pointercancel', end);
  let acc = 0;
  sub.tick((dt, t) => {
    acc += dt;
    if (!o.noAuto && acc > (o.every || 0.6) / F.speed && F.bubbles.length < F.max) { acc = 0; F.spawn(rand(50, S.w - 50), S.h + 90); }
    bg();
    for (let i = F.bubbles.length - 1; i >= 0; i--) {
      const b = F.bubbles[i];
      if (b.holding == null) { b.grow = Math.min(1, b.grow + dt * 2.2); b.y -= b.vy * dt; b.x += Math.sin(t * 1.3 + b.ph) * 18 * dt; }
      if (b.y < -b.r - 20) { F.bubbles.splice(i, 1); continue; }
      const r = b.r * (reduced() ? 1 : (0.3 + 0.7 * b.grow)), spr = bubbleSprite(b.hue, b.gold, b.strong), k = r / 64;
      c.drawImage(spr, b.x - 72 * k, b.y - 72 * k, 144 * k, 144 * k);
      if (b.face) { c.globalAlpha = 0.95; drawSprite(c, b.face, r * 0.95, b.x, b.y + r * 0.05); c.globalAlpha = 1; }
      if (b.label) { c.font = `900 ${Math.round(r * 1.05)}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = r * 0.14; c.strokeStyle = '#fff'; c.fillStyle = b.labelCol || '#ff4d5e'; c.strokeText(b.label, b.x, b.y + r * 0.06); c.fillText(b.label, b.x, b.y + r * 0.06); }
    }
    for (let i = F.bits.length - 1; i >= 0; i--) {
      const p = F.bits[i]; p.life -= dt;
      if (p.life <= 0) { F.bits.splice(i, 1); continue; }
      if (p.ring) { p.r += 220 * dt; c.strokeStyle = `hsla(${p.hue},80%,65%,${p.life * 2})`; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.stroke(); }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; c.fillStyle = `hsla(${p.hue},85%,60%,${p.life * 2})`; c.beginPath(); c.arc(p.x, p.y, 6, 0, 6.283); c.fill(); }
    }
    if (F.extra) F.extra(c, dt, t);
  });
  return F;
}

/* ═══════════════════ BUBBLES — 5 chapters ═══════════════════ */
function Bubbles(env) {
  env.root.className = 'screen game';
  const countChapter = (n, faces) => ({
    goal: n,
    intro: n === 5 ? 'Pop the bubbles, and count!' : 'Count to ten!',
    start(ctx) {
      const ok = gate();
      const F = bubbleField(ctx.sub, {
        speed: (n === 5 ? 1 : 1.35) + ctx.loop * 0.2,
        kinds: () => (faces ? { face: pick(faces) } : {}),
        onPop(b) {
          if (ctx.busy() || !ok(700)) return; // one number at a time, however many fingers
          const col = `hsl(${b.hue},85%,55%)`;
          ctx.win(col);
          const k = ctx.hud.count;
          bigNumber(ctx.sub, k, b.x, b.y, col); Say.say(NUM_WORDS[k] + '!'); Snd.count(k);
        },
      });
      void F;
    },
  });
  const freeAnimals = {
    goal: 6, intro: 'Pop the bubbles to free the animals!',
    start(ctx) {
      const fallers = [];
      const F = bubbleField(ctx.sub, {
        ground: true, max: 9, every: 0.9,
        kinds: () => { const a = pick(SOUND_ANIMALS); return { face: a[0], data: a, r: rand(70, 96) }; },
        onPop(b) {
          const [ch, snd, name] = b.data;
          fallers.push({ ch, x: b.x, y: b.y, vy: -220, landed: false, ph: rand(0, 6) });
          hello(name, snd);
          if (!ctx.busy()) ctx.win();
        },
      });
      F.extra = (c, dt, t) => {
        const S = F.S, gy = S.h * 0.84;
        for (const f of fallers) {
          if (!f.landed) { f.vy += 900 * dt; f.y += f.vy * dt; if (f.y >= gy) { f.y = gy; if (Math.abs(f.vy) > 120) f.vy *= -0.45; else { f.vy = 0; f.landed = true; } } }
          const bob = f.landed ? Math.abs(Math.sin(t * 3 + f.ph)) * 10 : 0;
          drawSprite(c, f.ch, 78, f.x, f.y - 39 - bob);
        }
        if (fallers.length > 12) fallers.shift();
      };
    },
  };
  const colourHunt = {
    goal: 6,
    intro: (loop) => `Pop the ${['blue', 'red', 'yellow', 'green'][loop % 4]} bubbles!`,
    start(ctx) {
      const target = ['blue', 'red', 'yellow', 'green'][ctx.loop % 4];
      const others = shuffle(CNAMES.filter((c) => c !== target)).slice(0, 2);
      const badge = el('div', 'target-badge', ctx.sub.root);
      badge.style.setProperty('--c', COLORS[target]);
      const ok = gate();
      bubbleField(ctx.sub, {
        max: 12,
        kinds: () => { const cn = Math.random() < 0.5 ? target : pick(others); return { hue: HUES[cn], strong: true, data: cn, r: rand(56, 86) }; },
        onPop(b) {
          if (ctx.busy()) return;
          if (b.data === target && ok(650)) { ctx.win(COLORS[target]); Say.say([cap(target) + '!', NUM_WORDS[ctx.hud.count] + '!']); bigNumber(ctx.sub, ctx.hud.count, b.x, b.y, COLORS[target]); }
          else if (b.data !== target) Say.say(cap(b.data) + '!', { polite: true });
        },
      });
    },
  };
  const giant = {
    goal: 4, intro: 'Hold your finger to make a giant bubble!',
    start(ctx) {
      let tone = 0;
      const F = bubbleField(ctx.sub, {
        max: 4, every: 1.6, noSwipe: true,
        onEmpty(p, id) { const b = F.spawn(p.x, p.y, { r: 34, vy: 45 }); if (b) b.holding = id; },
        onMove(p, id) { const b = F.bubbles.find((x) => x.holding === id); if (b) { b.x = p.x; b.y = p.y; } },
        onUp(id) { const b = F.bubbles.find((x) => x.holding === id); if (b) { b.holding = null; b.giant = b.r > 95; } },
        onPop(b) {
          if (!b.giant || ctx.busy()) return;
          const p = { x: b.x, y: b.y };
          burst(ctx.sub.root, p.x, p.y, ['⭐', '✨', '💖', '🌈'], 12, 260);
          Snd.tada(); Say.say(pick(['Amazing!', 'Yay!', 'Hooray!']));
          ctx.win();
        },
      });
      F.extra = (c, dt) => {
        for (const b of F.bubbles) {
          if (b.holding == null) continue;
          b.r = Math.min(200, b.r + 150 * dt);
          tone += dt; if (tone > 0.14) { tone = 0; Snd.blip(300 + b.r * 4, 0.05); }
          if (b.r >= 200) { b.holding = null; b.giant = true; }
        }
      };
      const hint = el('div', 'hold-hint', ctx.sub.root, '👆');
      ctx.sub.later(() => hint.remove(), 5000);
    },
  };
  playChapters(env, [
    countChapter(5, null),
    freeAnimals,
    colourHunt,
    giant,
    countChapter(10, BUBBLE_SKINS[1]),
  ]);
}

/* ═══════════════════ ANIMALS — 4 chapters per world (farm → jungle → garden) ═══════════════════ */
function animalGrid(sub, list) {
  const grid = el('div', 'agrid', sub.root);
  return shuffle(list).map(([ch, voice, name], i) => {
    const spot = el('div', 'spot', grid);
    el('div', 'shadow', spot);
    const breathe = el('div', 'breathe', spot); breathe.style.animationDelay = `-${(i * 0.37).toFixed(2)}s`;
    const face = el('div', 'aface', breathe, ch);
    const tick = el('div', 'tick', spot, '⭐');
    const m = sub.mover(face, { s: 0, y: -120 }), tm = sub.mover(tick, { s: 0 });
    sub.later(() => { m.s.cfg(0.55, 0.45); m.y.cfg(0.6, 0.5); m.s.t = 1; m.y.t = 0; m.kick(); }, 80 * i);
    return { spot, face, m, tm, voice, name, ch, got: false };
  });
}
function cheerSpot(sub, s) { s.m.press(0.9); s.m.squash(0.4); s.m.jump(34); s.m.wiggle(8); setTimeout(() => s.m.release(), 120); const p = centerOf(s.spot, sub); burst(sub.root, p.x, p.y - 30, ['🎵', '🎶', '💛', '✨'], 4); }
function Animals(env) {
  env.root.className = 'screen game';
  const world = (loop) => ANIMAL_SETS[loop % ANIMAL_SETS.length];
  const explore = {
    goal: 8, intro: 'Tap the animals!',
    start(ctx) {
      addScene(ctx.sub, world(ctx.loop).scene);
      const spots = animalGrid(ctx.sub, world(ctx.loop).list);
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const sp = e.target.closest('.spot'); const s = sp && spots.find((x) => x.spot === sp); if (!s) return;
        cheerSpot(ctx.sub, s); hello(s.name, s.voice);
        if (!s.got && !ctx.busy()) { s.got = true; s.tm.s.cfg(0.45, 0.45); s.tm.s.t = 1; s.tm.kick(); ctx.win(); }
      });
      makeHint(ctx.sub, () => { const s = spots.find((x) => !x.got); return s && centerOf(s.spot, ctx.sub); });
    },
  };
  const whereIs = {
    goal: 4, intro: null,
    start(ctx) {
      addScene(ctx.sub, world(ctx.loop).scene);
      const spots = animalGrid(ctx.sub, world(ctx.loop).list);
      const asks = shuffle(spots).slice(0, 4); let ask = 0, wait = false;
      const q = (d = 300) => Say.say(`Where is the ${asks[ask].name.toLowerCase()}?`, { delay: d });
      q(400);
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const sp = e.target.closest('.spot'); const s = sp && spots.find((x) => x.spot === sp); if (!s || wait || ctx.busy()) return;
        if (s === asks[ask]) {
          cheerSpot(ctx.sub, s); wait = true; Say.say(['Yay!', s.name + '!']); setTimeout(() => { lastVoice[s.voice] = 0; speak(s.voice); }, 1000);
          s.tm.s.cfg(0.45, 0.45); s.tm.s.t = 1; s.tm.kick();
          const done = ctx.win();
          ctx.sub.later(() => { wait = false; if (!done) { ask++; q(); } }, 1800);
        } else { s.m.wiggle(10); hello(s.name, s.voice); ctx.sub.later(() => q(0), 1900); }
      });
      makeHint(ctx.sub, () => asks[ask] && centerOf(asks[ask].spot, ctx.sub), 7000);
    },
  };
  const soundQuiz = {
    goal: 4, intro: null,
    start(ctx) {
      addScene(ctx.sub, world(ctx.loop).scene);
      const pool = world(ctx.loop).list.filter((a) => Sfx.buf[a[1]]);
      const row = el('div', 'quiz-row', ctx.sub.root);
      const play = el('div', 'quiz-play', ctx.sub.root, '🔊');
      let target = null, opts = [], wait = false;
      const sound = (d = 0) => { setTimeout(() => { if (target) { lastVoice[target[1]] = 0; speak(target[1]); } }, d); };
      const round = () => {
        row.innerHTML = '';
        const three = shuffle(pool.length >= 3 ? pool : world(ctx.loop).list).slice(0, 3);
        target = pick(three);
        opts = three.map((a, i) => {
          const b = el('div', 'quiz-opt', row); const f = el('span', '', b, a[0]);
          const m = ctx.sub.mover(b, { s: 0 }); ctx.sub.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 100 + i * 100);
          return { a, b, m, f };
        });
        Say.say('Who says this?', { delay: 300 }); sound(1500);
      };
      round();
      ctx.sub.on(play, 'pointerdown', (e) => { e.stopPropagation(); Snd.blip(700, 0.1); sound(0); });
      ctx.sub.on(row, 'pointerdown', (e) => {
        const o = opts.find((x) => x.b === e.target.closest('.quiz-opt')); if (!o || wait || ctx.busy()) return;
        if (o.a === target) {
          wait = true; o.m.jump(40); o.m.pulse(0.3); Say.say(['Yay!', o.a[2] + '!']); sound(1000);
          const p = centerOf(o.b, ctx.sub); burst(ctx.sub.root, p.x, p.y, ['✨', '⭐', '💖'], 8, 180);
          const done = ctx.win();
          ctx.sub.later(() => { wait = false; if (!done) round(); }, 2300);
        } else { o.m.wiggle(12); hello(o.a[2], o.a[1]); sound(1900); }
      });
      makeHint(ctx.sub, () => { const o = opts.find((x) => x.a === target); return o && centerOf(o.b, ctx.sub); }, 9000);
    },
  };
  const parade = {
    goal: 8, intro: 'Animal parade!',
    start(ctx) {
      addScene(ctx.sub, world(ctx.loop).scene);
      const W = () => ctx.sub.root.clientWidth, H = () => ctx.sub.root.clientHeight;
      const list = world(ctx.loop).list;
      const walkers = list.map(([ch, voice, name], i) => {
        const n = el('div', 'walker', ctx.sub.root, ch);
        const m = ctx.sub.mover(n);
        return { n, m, ch, voice, name, x: W() + i * 230, got: false, ph: rand(0, 6) };
      });
      ctx.sub.tick((dt, t) => {
        for (const w of walkers) {
          w.x -= (110 + ctx.loop * 15) * dt;
          if (w.x < -160) { w.x += walkers.length * 230; }
          w.n.style.left = w.x + 'px';
          w.n.style.top = (H() * 0.62 - Math.abs(Math.sin(t * 5 + w.ph)) * 14) + 'px';
        }
      });
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const w = walkers.find((x) => x.n === e.target.closest('.walker')); if (!w) return;
        w.m.jump(60); w.m.wiggle(12); hello(w.name, w.voice); Snd.hop();
        if (!w.got && !ctx.busy()) { w.got = true; ctx.win(); }
      });
    },
  };
  playChapters(env, [explore, whereIs, soundQuiz, parade]);
}

/* ═══════════════════ PEEKABOO — 5 chapters ═══════════════════ */
function peekGrid(sub, n) {
  const grid = el('div', 'pgrid', sub.root); grid.dataset.n = n;
  let pool = shuffle(HIDERS);
  return shuffle(COVERS).slice(0, n).map((cv, i) => {
    const slot = el('div', 'pslot', grid);
    slot.style.setProperty('--bg', cv.bg);
    const an = el('div', 'panimal', slot); const co = el('div', 'pcover', slot, cv.ch);
    const am = sub.mover(an, { s: 0.3, o: 0, y: 30 }), cm = sub.mover(co, { s: 0 });
    sub.later(() => { cm.s.cfg(0.55, 0.45); cm.s.t = 1; cm.kick(); }, 70 * i);
    const st = { slot, an, co, am, cm, cv, open: false, found: false, hider: pool.pop() };
    an.textContent = st.hider[0];
    return st;
  });
}
function peekOpen(st) {
  const w = st.slot.clientWidth, h = st.slot.clientHeight, mv = st.cv.move;
  st.open = true;
  st.cm.x.cfg(0.85, 0.35); st.cm.y.cfg(0.85, 0.35); st.cm.r.cfg(0.85, 0.35);
  st.cm.x.t = mv.x * w; st.cm.y.t = mv.y * h; st.cm.r.t = mv.r; st.cm.kick();
  st.am.s.cfg(0.5, 0.42); st.am.o.cfg(1, 0.2); st.am.y.cfg(0.6, 0.4); st.am.s.t = 1; st.am.o.t = 1; st.am.y.t = 0; st.am.kick();
}
function peekClose(st) {
  st.open = false;
  st.am.s.cfg(1, 0.3); st.am.o.cfg(1, 0.25); st.am.y.cfg(1, 0.3); st.am.s.t = 0.3; st.am.o.t = 0; st.am.y.t = 30; st.am.kick();
  st.cm.x.cfg(0.8, 0.45); st.cm.y.cfg(0.8, 0.45); st.cm.r.cfg(0.8, 0.45); st.cm.x.t = 0; st.cm.y.t = 0; st.cm.r.t = 0; st.cm.kick();
}
function Peekaboo(env) {
  env.root.className = 'screen game peek';
  const findAll = (n) => ({
    goal: n, intro: 'Who is hiding?',
    start(ctx) {
      addScene(ctx.sub, 'garden');
      const slots = peekGrid(ctx.sub, n);
      ctx.sub.every(() => { const h = slots.filter((x) => !x.found); if (!h.length) return; const st = pick(h); st.cm.wiggle(9); Snd.blip(1200, 0.06); setTimeout(() => Snd.blip(1500, 0.06), 110); }, 2600);
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const st = slots.find((x) => x.slot === e.target.closest('.pslot')); if (!st) return;
        if (!st.found) {
          st.found = true; peekOpen(st); st.an.classList.add('happy');
          Say.say(['Peekaboo!', st.hider[2] + '!']); setTimeout(() => { lastVoice[st.hider[1]] = 0; speak(st.hider[1]); }, 1500);
          const p = centerOf(st.slot, ctx.sub); burst(ctx.sub.root, p.x, p.y, ['✨', '💖', '⭐'], 6);
          if (!ctx.busy()) ctx.win();
        } else { st.am.wiggle(14); st.am.squash(0.3); hello(st.hider[2], st.hider[1]); }
      });
      makeHint(ctx.sub, () => { const s = slots.find((x) => !x.found); return s && centerOf(s.slot, ctx.sub); });
    },
  });
  const findOne = {
    goal: 3, intro: null,
    start(ctx) {
      addScene(ctx.sub, 'garden');
      let slots = [], target = null, wait = false;
      const round = () => {
        ctx.sub.root.querySelectorAll('.pgrid').forEach((g) => g.remove());
        slots = peekGrid(ctx.sub, ctx.loop ? 6 : 4); target = pick(slots);
        Say.say(`Find the ${target.hider[2].toLowerCase()}!`, { delay: 400 });
      };
      round();
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const st = slots.find((x) => x.slot === e.target.closest('.pslot')); if (!st || wait || st.open || ctx.busy()) return;
        peekOpen(st);
        if (st === target) {
          wait = true; st.an.classList.add('happy');
          Say.say(['Peekaboo!', st.hider[2] + '!']); setTimeout(() => { lastVoice[st.hider[1]] = 0; speak(st.hider[1]); }, 1400);
          const p = centerOf(st.slot, ctx.sub); burst(ctx.sub.root, p.x, p.y, ['✨', '💖', '⭐'], 8, 170);
          const done = ctx.win();
          ctx.sub.later(() => { wait = false; if (!done) round(); }, 2600);
        } else {
          hello(st.hider[2], st.hider[1]);
          ctx.sub.later(() => { peekClose(st); Say.say(`Find the ${target.hider[2].toLowerCase()}!`, { polite: true }); }, 1600);
        }
      });
      makeHint(ctx.sub, () => target && !target.open && centerOf(target.slot, ctx.sub), 9000);
    },
  };
  const clouds = {
    goal: 5, intro: 'Tap the clouds!',
    start(ctx) {
      addScene(ctx.sub, 'sky');
      const W = () => ctx.sub.root.clientWidth, H = () => ctx.sub.root.clientHeight;
      const flyers = shuffle([['🐦', 'bird', 'Birdie'], ['🦉', 'owl', 'Owl'], ['🐝', 'bee', 'Bee'], ['🦜', 'parrot', 'Parrot'], ['🐥', 'chick', 'Chick'], ['🦆', 'duck', 'Duck']]);
      let fi = 0;
      const make = (x) => {
        const n = el('div', 'pcloud', ctx.sub.root); el('span', 'cl', n, '☁️');
        const who = flyers[fi++ % flyers.length]; const a = el('span', 'who', n, who[0]);
        const m = ctx.sub.mover(n), am = ctx.sub.mover(a, { s: 0, o: 0 });
        return { n, m, a, am, who, x, y: rand(0.16, 0.6), v: rand(40, 70), open: false };
      };
      const cl = [0, 1, 2, 3].map((i) => make(-200 - i * 330 + W()));
      ctx.sub.tick((dt) => {
        for (const c of cl) {
          c.x += c.v * dt; if (c.x > W() + 60) { c.x = -320; c.y = rand(0.16, 0.6); if (c.open) reset(c); }
          c.n.style.left = c.x + 'px'; c.n.style.top = (c.y * H()) + 'px';
        }
      });
      const reset = (c) => { c.open = false; c.n.querySelector('.cl').style.opacity = '1'; c.am.s.t = 0; c.am.o.t = 0; c.am.kick(); const who = flyers[fi++ % flyers.length]; c.who = who; c.a.textContent = who[0]; };
      ctx.sub.on(ctx.sub.root, 'pointerdown', (e) => {
        const c = cl.find((x) => x.n === e.target.closest('.pcloud')); if (!c) return;
        if (c.open) { c.am.wiggle(12); hello(c.who[2], c.who[1]); return; }
        c.open = true; c.n.querySelector('.cl').style.opacity = '0.15';
        c.am.s.cfg(0.5, 0.45); c.am.o.cfg(1, 0.2); c.am.s.t = 1; c.am.o.t = 1; c.am.kick();
        Say.say(['Peekaboo!', c.who[2] + '!']); setTimeout(() => { lastVoice[c.who[1]] = 0; speak(c.who[1]); }, 1400);
        if (!ctx.busy()) ctx.win();
        ctx.sub.later(() => reset(c), 3500);
      });
      makeHint(ctx.sub, () => { const c = cl.find((x) => !x.open && x.x > 60 && x.x < W() - 200); return c && { x: c.x + 110, y: c.y * H() + 90 }; }, 7000);
    },
  };
  playChapters(env, [findAll(4), findOne, findAll(6), clouds, findAll(9)]);
}
