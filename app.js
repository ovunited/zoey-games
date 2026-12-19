/* Zoey's Games: nine offline toddler games. No network, no text, no fail states. */
'use strict';

/* ═══════════════════ Utilities ═══════════════════ */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => RM.matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

/* ═══════════════════ One display-synced loop ═══════════════════ */
const Loop = {
  fns: new Set(), raf: 0, last: 0,
  add(f) { this.fns.add(f); this.kick(); },
  remove(f) { this.fns.delete(f); },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(Loop.frame); } },
  frame(t) {
    const dt = Math.min(0.05, Math.max(0, (t - Loop.last) / 1000));
    Loop.last = t; Loop.raf = 0;
    for (const f of [...Loop.fns]) {
      try { if (f(dt, t / 1000) === false) Loop.fns.delete(f); } catch (e) { Loop.fns.delete(f); console.error(e); }
    }
    if (Loop.fns.size) Loop.raf = requestAnimationFrame(Loop.frame);
  },
};

/* ═══════════════════ Springs (damping ratio + response, like Apple) ═══════════════════ */
class Spring {
  constructor(v = 0, damping = 1, response = 0.35) { this.v = v; this.t = v; this.vel = 0; this.cfg(damping, response); }
  cfg(damping, response) {
    if (reduced()) damping = Math.max(1, damping);
    this.k = (2 * Math.PI / response) ** 2;
    this.c = 4 * Math.PI * damping / response;
    return this;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -this.k * (this.v - this.t) - this.c * this.vel;
      this.vel += a * h; this.v += this.vel * h;
    }
  }
  get rest() { return Math.abs(this.v - this.t) < 0.002 && Math.abs(this.vel) < 0.02; }
  snap(v) { this.v = this.t = v; this.vel = 0; }
}

/* Moves one element with independent x / y / scale / rotation / opacity springs. */
class Mover {
  constructor(node, { x = 0, y = 0, s = 1, r = 0, o = 1 } = {}) {
    this.el = node;
    this.x = new Spring(x); this.y = new Spring(y); this.s = new Spring(s); this.r = new Spring(r); this.o = new Spring(o);
    this.all = [this.x, this.y, this.s, this.r, this.o];
    this.running = false; this.onFrame = null;
    this.apply();
  }
  kick() {
    if (this.running) return;
    this.running = true;
    Loop.add((dt) => {
      let rest = true;
      for (const s of this.all) { s.step(dt); if (!s.rest) rest = false; }
      if (rest) for (const s of this.all) s.snap(s.t);
      this.apply();
      if (this.onFrame) this.onFrame();
      if (rest) { this.running = false; return false; }
    });
  }
  apply() {
    const st = this.el.style;
    st.transform = `translate3d(${this.x.v.toFixed(2)}px,${this.y.v.toFixed(2)}px,0) rotate(${this.r.v.toFixed(2)}deg) scale(${Math.max(0, this.s.v).toFixed(4)})`;
    st.opacity = clamp(this.o.v, 0, 1).toFixed(3);
  }
  press(to = 0.88) { this.s.cfg(1, 0.16); this.s.t = to; this.kick(); }
  release() { this.s.cfg(0.55, 0.38); this.s.t = 1; this.kick(); }
  wiggle(amount = 12) {
    if (reduced()) return;
    this.r.cfg(0.22, 0.42); this.r.t = 0;
    this.r.vel += (Math.random() < 0.5 ? -1 : 1) * amount * 30; this.kick();
  }
  jump(px = 40) { if (reduced()) return; this.y.cfg(0.45, 0.42); this.y.vel -= px * 14; this.kick(); }
  spin() { if (reduced()) return; this.r.cfg(0.9, 0.55); this.r.t += 360; this.kick(); }
  pulse(a = 0.3) { if (reduced()) return; this.s.cfg(0.35, 0.4); this.s.vel += a * 22; this.kick(); }
}

/* ═══════════════════ Audio: everything synthesised, nothing fetched ═══════════════════ */
const A = {
  ctx: null, out: null, noiseBuf: null, voices: 0, MAX: 36,
  unlock() {
    try {
      if (!this.ctx) {
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        this.ctx = new C({ latencyHint: 'interactive' });
        const comp = this.ctx.createDynamicsCompressor(); // limiter: palm-mashing never gets loud
        comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 8;
        comp.attack.value = 0.003; comp.release.value = 0.25;
        this.out = this.ctx.createGain(); this.out.gain.value = 0.6;
        this.out.connect(comp); comp.connect(this.ctx.destination);
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, len);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch (e) {}
  },
  go(cost = 1) { return !!this.ctx && this.voices + cost <= this.MAX; },
  _env(now, { a = 0.005, h = 0, d = 0.4, g = 0.3 }) {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(g, now + a);
    if (h) env.gain.setValueAtTime(g, now + a + h);
    env.gain.exponentialRampToValueAtTime(0.0001, now + a + h + d);
    return env;
  },
  _filter(now, f, total) {
    const fl = this.ctx.createBiquadFilter();
    fl.type = f.type || 'lowpass'; fl.frequency.setValueAtTime(f.f, now); fl.Q.value = f.q || 1;
    if (f.to) fl.frequency.exponentialRampToValueAtTime(f.to, now + total);
    return fl;
  },
  tone(f, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, now = c.currentTime + (o.t || 0);
    const a = o.a ?? 0.005, h = o.h || 0, d = o.d ?? 0.4, total = a + h + d;
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, now);
    if (o.curve) for (const [tt, ff] of o.curve) osc.frequency.linearRampToValueAtTime(ff, now + tt);
    if (o.detune) osc.detune.value = o.detune;
    const env = this._env(now, { a, h, d, g: o.g ?? 0.3 });
    let node = osc;
    if (o.filter) { const fl = this._filter(now, o.filter, total); osc.connect(fl); node = fl; }
    if (o.vib) {
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = o.vibRate || 6; lg.gain.value = o.vib;
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(now); lfo.stop(now + total + 0.05);
    }
    node.connect(env); env.connect(this.out);
    this.voices++;
    osc.onended = () => { this.voices--; try { env.disconnect(); } catch (e) {} };
    osc.start(now); osc.stop(now + total + 0.05);
  },
  noise(o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, now = c.currentTime + (o.t || 0);
    const a = o.a ?? 0.005, h = o.h || 0, d = o.d ?? 0.3, total = a + h + d;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const fl = this._filter(now, { type: o.type || 'bandpass', f: o.f || 1000, q: o.q || 1, to: o.to }, total);
    const env = this._env(now, { a, h, d, g: o.g ?? 0.2 });
    src.connect(fl); fl.connect(env); env.connect(this.out);
    this.voices++;
    src.onended = () => { this.voices--; try { env.disconnect(); } catch (e) {} };
    src.start(now, Math.random() * 0.5); src.stop(now + total + 0.05);
  },
};

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const PENTA = [0, 2, 4, 7, 9];
const pentaMidi = (i, base = 60) => base + 12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5];

const Snd = {
  bell(f, g = 0.22, t = 0) {
    if (!A.go(3)) return;
    A.tone(f, { d: 1.3, g, t }); A.tone(f * 2.76, { d: 0.5, g: g * 0.25, t }); A.tone(f * 5.4, { d: 0.18, g: g * 0.12, t });
  },
  xylo(f, g = 0.32) {
    if (!A.go(3)) return;
    A.tone(f, { d: 1.0, g }); A.tone(f * 3.01, { d: 0.16, g: g * 0.35 }); A.tone(f * 6.2, { d: 0.05, g: g * 0.15 });
  },
  marimba(f, g = 0.3) { if (!A.go(2)) return; A.tone(f, { d: 0.55, g }); A.tone(f * 4, { d: 0.07, g: g * 0.3 }); },
  pluck(f, g = 0.22) { if (!A.go(1)) return; A.tone(f, { type: 'triangle', d: 0.55, g, filter: { type: 'lowpass', f: f * 6, to: f * 1.5 } }); },
  boop(f, g = 0.28) { if (!A.go(1)) return; A.tone(f * 0.7, { curve: [[0.06, f]], d: 0.35, g }); },
  pop(r = 1) {
    if (!A.go(2)) return;
    const f = rand(520, 720) / clamp(r, 0.6, 1.8);
    A.tone(f * 1.7, { curve: [[0.08, f * 0.6]], d: 0.09, g: 0.32 });
    A.noise({ type: 'highpass', f: 3000, d: 0.03, g: 0.06 });
  },
  blip(f = 880, g = 0.15) { if (!A.go(1)) return; A.tone(f, { curve: [[0.05, f * 1.25]], d: 0.12, g }); },
  hop() { if (!A.go(1)) return; A.tone(380, { curve: [[0.1, 720]], d: 0.14, g: 0.16 }); },
  splash() {
    if (!A.go(2)) return;
    A.noise({ f: 2200, to: 450, q: 0.8, a: 0.01, d: 0.4, g: 0.22 });
    A.tone(650, { curve: [[0.05, 1400]], d: 0.06, g: 0.08 });
  },
  blub() {
    if (!A.go(2)) return;
    A.tone(260, { curve: [[0.08, 640]], d: 0.1, g: 0.24 });
    A.tone(340, { curve: [[0.08, 820]], d: 0.1, g: 0.18, t: 0.11 });
  },
  whistle() { if (!A.go(1)) return; A.tone(480, { curve: [[0.5, 1500]], a: 0.05, h: 0.3, d: 0.15, g: 0.035 }); },
  boom() {
    if (!A.go(2)) return;
    A.noise({ type: 'lowpass', f: 700, to: 90, a: 0.005, d: 0.9, g: 0.32 });
    A.tone(95, { curve: [[0.4, 42]], d: 0.5, g: 0.28 });
  },
  crackle() { for (let i = 0; i < 7; i++) if (A.go(1)) A.noise({ type: 'highpass', f: 4500, d: 0.02, g: 0.045, t: 0.25 + Math.random() * 0.55 }); },
  whoosh() { if (!A.go(1)) return; A.noise({ f: 300, to: 2600, q: 1.2, a: 0.12, d: 0.4, g: 0.22 }); },
  chime() { [72, 76, 79, 84].forEach((m, i) => Snd.bell(mtof(m), 0.18, i * 0.1)); },
  tada() { [67, 72, 76, 79, 84, 88].forEach((m, i) => Snd.bell(mtof(m), 0.16, i * 0.09)); },
  thunk() { if (!A.go(1)) return; A.tone(220, { curve: [[0.12, 120]], d: 0.16, g: 0.3 }); },
  peekaboo() {
    if (!A.go(3)) return;
    A.tone(660, { type: 'triangle', d: 0.1, g: 0.16 });
    A.tone(880, { type: 'triangle', d: 0.1, g: 0.16, t: 0.14 });
    A.tone(1046, { type: 'triangle', curve: [[0.25, 1400]], a: 0.01, d: 0.35, g: 0.18, t: 0.3 });
  },
  bye() { if (!A.go(2)) return; A.tone(784, { d: 0.25, g: 0.12 }); A.tone(523, { d: 0.4, g: 0.12, t: 0.15 }); },
};

/* Gentle synthesised animal voices. */
const Voice = {
  cow() {
    A.tone(120, { type: 'sawtooth', curve: [[0.25, 138], [1.1, 92]], a: 0.12, h: 0.7, d: 0.4, g: 0.32, filter: { type: 'lowpass', f: 650, q: 3 } });
    A.tone(60, { type: 'square', curve: [[1.1, 46]], a: 0.15, h: 0.6, d: 0.4, g: 0.05, filter: { type: 'lowpass', f: 300 } });
  },
  dog() {
    for (const t of [0, 0.3]) {
      A.tone(420, { type: 'sawtooth', curve: [[0.04, 540], [0.15, 260]], a: 0.005, h: 0.04, d: 0.12, g: 0.3, t, filter: { type: 'lowpass', f: 1500 } });
      A.noise({ f: 900, d: 0.08, g: 0.1, t });
    }
  },
  cat() {
    A.tone(520, { type: 'sawtooth', curve: [[0.2, 820], [0.55, 620], [0.8, 470]], a: 0.06, h: 0.5, d: 0.3, g: 0.22, vib: 14, vibRate: 5, filter: { type: 'bandpass', f: 1800, q: 1.5 } });
  },
  duck() {
    for (const t of [0, 0.22]) {
      A.tone(290, { type: 'sawtooth', curve: [[0.12, 230]], a: 0.01, h: 0.07, d: 0.08, g: 0.36, t, filter: { type: 'bandpass', f: 1100, q: 5 } });
    }
  },
  sheep() {
    A.tone(380, { type: 'sawtooth', curve: [[0.7, 330]], a: 0.05, h: 0.55, d: 0.3, g: 0.28, vib: 26, vibRate: 8, filter: { type: 'bandpass', f: 1300, q: 2.5 } });
  },
  pig() {
    for (const t of [0, 0.24]) {
      A.tone(190, { type: 'square', curve: [[0.14, 140]], a: 0.01, h: 0.06, d: 0.1, g: 0.26, t, filter: { type: 'bandpass', f: 700, q: 4 } });
      A.noise({ type: 'lowpass', f: 600, d: 0.12, g: 0.12, t });
    }
  },
  bird() {
    for (let i = 0; i < 3; i++) A.tone(2400, { curve: [[0.06, 3600], [0.09, 2800]], a: 0.005, h: 0.04, d: 0.06, g: 0.16, t: i * 0.13 });
  },
  chick() {
    for (let i = 0; i < 2; i++) A.tone(3000, { curve: [[0.08, 3900], [0.12, 3200]], a: 0.005, h: 0.05, d: 0.06, g: 0.14, t: i * 0.18 });
  },
  frog() {
    for (const t of [0, 0.3]) A.tone(140, { type: 'square', a: 0.01, h: 0.12, d: 0.08, g: 0.22, t, vib: 40, vibRate: 30, filter: { type: 'lowpass', f: 900 } });
  },
  bear() { A.tone(110, { type: 'sawtooth', a: 0.1, h: 0.4, d: 0.3, g: 0.22, vib: 18, vibRate: 22, filter: { type: 'lowpass', f: 480 } }); },
  monkey() {
    A.tone(480, { curve: [[0.12, 760]], d: 0.15, g: 0.18 });
    A.tone(480, { curve: [[0.12, 760]], d: 0.15, g: 0.18, t: 0.2 });
    A.tone(700, { curve: [[0.2, 1150]], a: 0.02, h: 0.1, d: 0.25, g: 0.18, t: 0.42 });
  },
  elephant() {
    A.tone(400, { type: 'sawtooth', curve: [[0.25, 720], [0.8, 520]], a: 0.08, h: 0.5, d: 0.3, g: 0.2, vib: 10, vibRate: 6, filter: { type: 'bandpass', f: 1500, q: 2 } });
  },
  bunny() { for (let i = 0; i < 3; i++) A.tone(600 + i * 200, { curve: [[0.07, 900 + i * 200]], d: 0.09, g: 0.15, t: i * 0.1 }); },
};
const lastVoice = {};
function speak(name) {
  const now = performance.now();
  if (!A.go(4) || now - (lastVoice[name] || 0) < 180) return;
  lastVoice[name] = now;
  (Voice[name] || Voice.bunny)();
}

/* ═══════════════════ Shared helpers for games ═══════════════════ */
function makeEnv(root) {
  const offs = [], ticks = [];
  return {
    root,
    on(t, ev, f, o) { t.addEventListener(ev, f, o); offs.push(() => t.removeEventListener(ev, f, o)); },
    tick(f) { ticks.push(f); Loop.add(f); },
    later(f, ms) { const id = setTimeout(f, ms); offs.push(() => clearTimeout(id)); return id; },
    every(f, ms) { const id = setInterval(f, ms); offs.push(() => clearInterval(id)); return id; },
    destroy() { offs.forEach((f) => f()); ticks.forEach((f) => Loop.remove(f)); root.innerHTML = ''; root.className = 'screen'; },
  };
}
function pos(env, e) { const r = env.root.getBoundingClientRect(); const k = env.root.clientWidth / (r.width || 1); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; }

function makeCanvas(env, keep = false) {
  const cv = el('canvas', 'fill', env.root);
  const c = cv.getContext('2d');
  const S = { cv, c, w: 0, h: 0, dpr: 1, onresize: null };
  const fit = () => {
    const w = env.root.clientWidth, h = env.root.clientHeight;
    if (!w || !h || (w === S.w && h === S.h)) return;
    let copy = null;
    if (keep && S.w) { copy = document.createElement('canvas'); copy.width = cv.width; copy.height = cv.height; copy.getContext('2d').drawImage(cv, 0, 0); }
    S.dpr = Math.min(2, window.devicePixelRatio || 1); S.w = w; S.h = h;
    cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr);
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    if (S.onresize) S.onresize(copy);
  };
  S.fit = fit;
  fit();
  env.on(window, 'resize', () => requestAnimationFrame(fit));
  return S;
}

const sprites = new Map();
function sprite(ch, size) {
  size = Math.round(size);
  const key = ch + '|' + size;
  let s = sprites.get(key);
  if (s) return s;
  const d = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  const box = Math.ceil(size * 1.4);
  cv.width = cv.height = Math.ceil(box * d);
  const c = cv.getContext('2d');
  c.scale(d, d); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `${size}px ${EMOJI_FONT}`;
  c.fillText(ch, box / 2, box / 2 + size * 0.06);
  s = { cv, box };
  sprites.set(key, s);
  return s;
}
function drawSprite(c, ch, size, x, y) { const s = sprite(ch, size); c.drawImage(s.cv, x - s.box / 2, y - s.box / 2, s.box, s.box); }

function burst(parent, x, y, chars, n = 6, spread = 130) {
  if (parent.childElementCount > 140) return;
  for (let i = 0; i < n; i++) {
    const s = el('span', 'pt', parent, pick(chars));
    const a = rand(0, Math.PI * 2), d = rand(0.45, 1) * spread;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.fontSize = rand(26, 48).toFixed(0) + 'px';
    s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px');
    s.style.setProperty('--dy', (Math.sin(a) * d - spread * 0.45).toFixed(0) + 'px');
    s.style.setProperty('--r', rand(-70, 70).toFixed(0) + 'deg');
    s.addEventListener('animationend', () => s.remove(), { once: true });
    setTimeout(() => s.remove(), 1600);
  }
}
function centerOf(node, env) {
  const r = node.getBoundingClientRect(), rr = env.root.getBoundingClientRect();
  return { x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height / 2 };
}

/* ═══════════════════ 1. Animal sounds ═══════════════════ */
const FARM = [
  ['🐮', 'cow', '#ffe3bd'], ['🐶', 'dog', '#ffd6e0'], ['🐱', 'cat', '#e4d9ff'], ['🦆', 'duck', '#fff2a6'],
  ['🐑', 'sheep', '#d6f5e8'], ['🐷', 'pig', '#ffcadb'], ['🐦', 'bird', '#cfe8ff'], ['🐸', 'frog', '#d9f5b5'],
];
function Animals(env) {
  env.root.className = 'screen game animals';
  const grid = el('div', 'agrid', env.root);
  const cards = shuffle(FARM).map(([ch, voice, col]) => {
    const card = el('div', 'acard', grid); card.style.background = col;
    const face = el('div', 'aface', card, ch);
    const m = new Mover(face);
    card._play = () => {
      m.press(0.9); m.wiggle(14); m.pulse(0.25); speak(voice);
      const p = centerOf(card, env);
      burst(env.root, p.x, p.y - 20, ['🎵', '🎶', '💛', '✨'], 4);
    };
    card._up = () => m.release();
    return card;
  });
  env.on(env.root, 'pointerdown', (e) => { const card = e.target.closest('.acard'); if (card) card._play(); });
  const up = (e) => { const card = e.target.closest && e.target.closest('.acard'); if (card) card._up(); };
  env.on(env.root, 'pointerup', up); env.on(env.root, 'pointercancel', up);
  void cards;
}

/* ═══════════════════ 2. Bubble pop ═══════════════════ */
function Bubbles(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const bubbles = [], bits = [];
  const MAXB = 22;
  const spawn = (x, y, r, rising = true) => {
    if (bubbles.length >= MAXB + 8) return;
    bubbles.push({ x, y, r: r || rand(38, 80), hue: rand(0, 360), ph: rand(0, 6.28), vy: rand(38, 75), grow: rising ? 1 : 0.2 });
  };
  for (let i = 0; i < 10; i++) spawn(rand(60, S.w - 60), rand(S.h * 0.2, S.h + 60));
  let acc = 0;
  const popAt = (x, y) => {
    let hit = false;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i], R = b.r * b.grow + 28;
      if ((b.x - x) ** 2 + (b.y - y) ** 2 < R * R) {
        bubbles.splice(i, 1); hit = true;
        Snd.pop(b.r / 55);
        const n = reduced() ? 6 : 12;
        for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; bits.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * rand(80, 220), vy: Math.sin(a) * rand(80, 220), life: 0.5, hue: b.hue }); }
        bits.push({ ring: true, x: b.x, y: b.y, r: b.r, life: 0.35, hue: b.hue });
      }
    }
    return hit;
  };
  const live = new Map();
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e); live.set(e.pointerId, p);
    if (!popAt(p.x, p.y)) { spawn(p.x, p.y, rand(40, 70), false); Snd.blip(rand(500, 800), 0.1); }
  });
  env.on(env.root, 'pointermove', (e) => { if (!live.has(e.pointerId)) return; const p = pos(env, e); popAt(p.x, p.y); });
  const end = (e) => live.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);

  env.tick((dt, t) => {
    acc += dt;
    if (acc > 0.55 && bubbles.length < MAXB) { acc = 0; spawn(rand(50, S.w - 50), S.h + 90); }
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#bfe9ff'); g.addColorStop(1, '#ffe1f0');
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.grow = Math.min(1, b.grow + dt * 2.2);
      b.y -= b.vy * dt; b.x += Math.sin(t * 1.3 + b.ph) * 18 * dt;
      if (b.y < -b.r - 20) { bubbles.splice(i, 1); continue; }
      const r = b.r * (reduced() ? 1 : (0.3 + 0.7 * b.grow));
      const rg = c.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.1, b.x, b.y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.85)');
      rg.addColorStop(0.55, `hsla(${b.hue},90%,85%,0.25)`);
      rg.addColorStop(1, `hsla(${(b.hue + 60) % 360},90%,70%,0.55)`);
      c.fillStyle = rg; c.beginPath(); c.arc(b.x, b.y, r, 0, 6.283); c.fill();
      c.lineWidth = 3; c.strokeStyle = `hsla(${b.hue},80%,70%,0.6)`; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(b.x - r * 0.4, b.y - r * 0.45, r * 0.18, r * 0.1, -0.6, 0, 6.283); c.fill();
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]; p.life -= dt;
      if (p.life <= 0) { bits.splice(i, 1); continue; }
      if (p.ring) {
        p.r += 220 * dt;
        c.strokeStyle = `hsla(${p.hue},80%,65%,${p.life * 2})`; c.lineWidth = 4;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.stroke();
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
        c.fillStyle = `hsla(${p.hue},85%,65%,${p.life * 2})`;
        c.beginPath(); c.arc(p.x, p.y, 6, 0, 6.283); c.fill();
      }
    }
  });
}

/* ═══════════════════ 3. Finger painting ═══════════════════ */
function Paint(env) {
  env.root.className = 'screen game paint';
  const BG = '#fffaf0';
  const S = makeCanvas(env, true), c = S.c;
  const clearAll = () => { c.fillStyle = BG; c.fillRect(0, 0, S.w, S.h); };
  S.onresize = (copy) => { clearAll(); if (copy) c.drawImage(copy, 0, 0, copy.width / S.dpr, copy.height / S.dpr); };
  clearAll();
  const brushes = new Map();
  let hueSeed = rand(0, 360);
  const W = () => clamp(Math.min(S.w, S.h) * 0.045, 26, 46);
  const dot = (x, y, hue) => {
    c.fillStyle = `hsl(${hue},92%,60%)`; c.beginPath(); c.arc(x, y, W() / 2, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(x - W() * 0.12, y - W() * 0.12, W() * 0.14, 0, 6.283); c.fill();
  };
  const seg = (b, x, y) => {
    const len = Math.hypot(x - b.x, y - b.y);
    if (len < 0.5) return;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = `hsl(${b.hue},92%,60%)`; c.lineWidth = W();
    c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(x, y); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = W() * 0.22;
    c.beginPath(); c.moveTo(b.x - W() * 0.12, b.y - W() * 0.12); c.lineTo(x - W() * 0.12, y - W() * 0.12); c.stroke();
    b.hue = (b.hue + len * 0.45) % 360; b.x = x; b.y = y; b.dist += len;
    if (b.dist > 150) { b.dist = 0; Snd.bell(mtof(pentaMidi(Math.floor((1 - y / S.h) * 10), 67)), 0.07); }
  };
  env.on(env.root, 'pointerdown', (e) => {
    if (e.target.closest('.sponge')) return;
    const p = pos(env, e);
    hueSeed = (hueSeed + 47) % 360;
    const b = { x: p.x, y: p.y, hue: hueSeed, dist: 0 };
    brushes.set(e.pointerId, b);
    dot(p.x, p.y, b.hue);
    Snd.bell(mtof(pentaMidi(Math.floor((1 - p.y / S.h) * 10), 67)), 0.09);
  });
  env.on(env.root, 'pointermove', (e) => {
    const b = brushes.get(e.pointerId); if (!b) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of (evs.length ? evs : [e])) { const p = pos(env, ce); seg(b, p.x, p.y); }
  });
  const end = (e) => brushes.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);

  // Sponge wipes the page with a growing circle.
  const sponge = el('div', 'sponge', env.root); el('span', '', sponge, '🧽');
  const sm = new Mover(sponge);
  let wiping = false;
  env.on(sponge, 'pointerdown', (e) => {
    e.stopPropagation(); sm.press(0.85); sm.wiggle(10);
    if (wiping) return; wiping = true; Snd.whoosh();
    const p = centerOf(sponge, env); let r = 0; const R = Math.hypot(S.w, S.h);
    env.tick(function wipe(dt) {
      r += R * dt * (reduced() ? 4 : 1.8);
      c.fillStyle = BG; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.283); c.fill();
      if (r >= R) { clearAll(); wiping = false; return false; }
    });
  });
  const sup = () => sm.release();
  env.on(sponge, 'pointerup', sup); env.on(sponge, 'pointercancel', sup);
}

/* ═══════════════════ 4. Peekaboo ═══════════════════ */
const HIDERS = [
  ['🐮', 'cow'], ['🐶', 'dog'], ['🐱', 'cat'], ['🦆', 'duck'], ['🐑', 'sheep'], ['🐷', 'pig'], ['🐥', 'chick'],
  ['🐸', 'frog'], ['🐻', 'bear'], ['🐵', 'monkey'], ['🐘', 'elephant'], ['🐰', 'bunny'], ['🐼', 'bear'], ['🐨', 'bear'],
];
const COVERS = [
  { ch: '🌳', bg: 'linear-gradient(180deg,#cdeeff 60%,#9fdc7c 60%)', floor: 'rgba(60,140,40,0.25)', move: { x: 0.62, y: 0.05, r: 14 } },
  { ch: '☁️', bg: 'linear-gradient(180deg,#a8dcff,#dff2ff)', floor: 'rgba(255,255,255,0.4)', move: { x: 0, y: -0.68, r: 0 } },
  { ch: '🚪', bg: 'linear-gradient(180deg,#ffd9b0,#ffc790)', floor: 'rgba(150,80,30,0.2)', move: { x: -0.62, y: 0, r: -6 } },
  { ch: '🎁', bg: 'linear-gradient(180deg,#ffe0f0,#ffc4e1)', floor: 'rgba(200,60,120,0.15)', move: { x: 0, y: -0.7, r: 24 } },
  { ch: '🌷', bg: 'linear-gradient(180deg,#fff4c4 60%,#b7e48c 60%)', floor: 'rgba(60,140,40,0.25)', move: { x: 0, y: 0.68, r: 0 } },
  { ch: '⛺', bg: 'linear-gradient(180deg,#d9f0ff 62%,#bfe39a 62%)', floor: 'rgba(60,140,40,0.25)', move: { x: 0.62, y: 0, r: 8 } },
];
function Peekaboo(env) {
  env.root.className = 'screen game peek';
  const grid = el('div', 'pgrid', env.root);
  let pool = shuffle(HIDERS);
  const nextHider = () => { if (!pool.length) pool = shuffle(HIDERS); return pool.pop(); };
  const slots = shuffle(COVERS).map((cv) => {
    const slot = el('div', 'pslot', grid);
    slot.style.setProperty('--bg', cv.bg); slot.style.setProperty('--floor', cv.floor);
    const an = el('div', 'panimal', slot); const co = el('div', 'pcover', slot, cv.ch);
    const am = new Mover(an, { s: 0.3, o: 0, y: 30 }); const cm = new Mover(co);
    const st = { slot, an, co, am, cm, cv, open: false, timer: 0, hider: nextHider() };
    an.textContent = st.hider[0];
    return st;
  });
  const close = (st) => {
    st.open = false;
    st.am.s.cfg(1, 0.3); st.am.o.cfg(1, 0.25); st.am.y.cfg(1, 0.3);
    st.am.s.t = 0.3; st.am.o.t = 0; st.am.y.t = 30; st.am.kick();
    st.cm.x.cfg(0.8, 0.45); st.cm.y.cfg(0.8, 0.45); st.cm.r.cfg(0.8, 0.45);
    st.cm.x.t = 0; st.cm.y.t = 0; st.cm.r.t = 0; st.cm.kick();
    env.later(() => { if (!st.open) { st.hider = nextHider(); st.an.textContent = st.hider[0]; } }, 450);
  };
  const open = (st) => {
    const w = st.slot.clientWidth, h = st.slot.clientHeight, mv = st.cv.move;
    if (!st.open) {
      st.open = true;
      st.cm.x.cfg(0.85, 0.35); st.cm.y.cfg(0.85, 0.35); st.cm.r.cfg(0.85, 0.35);
      st.cm.x.t = mv.x * w; st.cm.y.t = mv.y * h; st.cm.r.t = mv.r; st.cm.kick();
      st.am.s.cfg(0.5, 0.42); st.am.o.cfg(1, 0.2); st.am.y.cfg(0.6, 0.4);
      st.am.s.t = 1; st.am.o.t = 1; st.am.y.t = 0; st.am.kick();
      Snd.peekaboo();
      setTimeout(() => speak(st.hider[1]), 420);
      const p = centerOf(st.slot, env); burst(env.root, p.x, p.y, ['✨', '💖', '⭐'], 5);
    } else {
      st.am.wiggle(14); st.am.pulse(0.3); speak(st.hider[1]);
    }
    clearTimeout(st.timer);
    st.timer = env.later(() => close(st), 3400);
  };
  env.on(env.root, 'pointerdown', (e) => {
    const s = e.target.closest('.pslot'); if (!s) return;
    const st = slots.find((x) => x.slot === s);
    if (st) { st.cm.press(0.95); setTimeout(() => st.cm.release(), 90); open(st); }
  });
}

/* ═══════════════════ 5. Smash keys ═══════════════════ */
const KEY_COLORS = ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcB77', '#4d96ff', '#9b5de5', '#f15bb5', '#00c2d1'];
function Keys(env) {
  env.root.className = 'screen game keys';
  const grid = el('div', 'kgrid', env.root);
  const marks = ['', 'sq', 'st', 'hr'];
  const timbres = ['bell', 'marimba', 'pluck', 'boop'];
  const keys = [];
  for (let i = 0; i < 24; i++) {
    const k = el('div', 'key', grid);
    k.style.setProperty('--c', KEY_COLORS[(i * 3 + Math.floor(i / 6)) % KEY_COLORS.length]);
    const mark = el('i', marks[i % 4], k);
    void mark;
    const m = new Mover(k);
    const note = mtof(pentaMidi(23 - i, 55));
    const kind = (i * 7) % 4, timbre = timbres[Math.floor(i / 6) % 4];
    let litT = 0;
    k._hit = () => {
      m.press(0.86);
      if (kind === 0) m.wiggle(10); else if (kind === 1) m.spin(); else if (kind === 2) m.jump(30); else m.pulse(0.35);
      Snd[timbre](note);
      k.classList.add('lit'); clearTimeout(litT); litT = setTimeout(() => { k.classList.remove('lit'); m.release(); }, 160);
      const p = centerOf(k, env); burst(env.root, p.x, p.y, ['✨', '⭐', '💖', '🌟', '🎈'], 3, 110);
    };
    keys.push(k);
  }
  const over = new Map();
  const keyAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest ? t.closest('.key') : null; };
  env.on(env.root, 'pointerdown', (e) => { const k = e.target.closest('.key') || keyAt(e); over.set(e.pointerId, k); if (k) k._hit(); });
  env.on(env.root, 'pointermove', (e) => {
    if (!over.has(e.pointerId)) return;
    const k = keyAt(e);
    if (k && k !== over.get(e.pointerId)) k._hit();
    over.set(e.pointerId, k);
  });
  const end = (e) => over.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}

/* ═══════════════════ 6. Rainbow xylophone ═══════════════════ */
function Xylophone(env) {
  env.root.className = 'screen game xylo';
  const row = el('div', 'xrow', env.root);
  const rail1 = el('div', 'xrails', env.root), rail2 = el('div', 'xrails', env.root);
  const colors = ['#ff4d4d', '#ff8c1a', '#ffd21a', '#5ccf4a', '#22b8cf', '#3d7bff', '#8f5cff', '#e05cd6'];
  const notes = [60, 62, 64, 65, 67, 69, 71, 72];
  const bars = colors.map((col, i) => {
    const b = el('div', 'bar', row);
    b.style.setProperty('--c', col);
    b.style.height = (88 - i * 5) + '%';
    const m = new Mover(b);
    let lt = 0;
    b._hit = () => {
      m.s.cfg(1, 0.12); m.s.t = 0.95; m.kick();
      m.y.cfg(0.5, 0.35); m.y.vel += 260; m.kick();
      Snd.xylo(mtof(notes[i] + 12));
      b.classList.add('lit'); clearTimeout(lt); lt = setTimeout(() => { b.classList.remove('lit'); m.release(); }, 150);
      const p = centerOf(b, env); burst(env.root, p.x, p.y - b.clientHeight * 0.3, ['🎵', '🎶'], 2, 120);
    };
    return b;
  });
  const placeRails = () => {
    const r = row.getBoundingClientRect(), rr = env.root.getBoundingClientRect();
    const top = r.top - rr.top, h = r.height;
    rail1.style.top = (top + h * 0.5 - h * 0.3) + 'px';
    rail2.style.top = (top + h * 0.5 + h * 0.28) + 'px';
  };
  requestAnimationFrame(placeRails); env.on(window, 'resize', () => requestAnimationFrame(placeRails));
  void bars;
  const over = new Map();
  const barAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest ? t.closest('.bar') : null; };
  env.on(env.root, 'pointerdown', (e) => { const b = e.target.closest('.bar') || barAt(e); over.set(e.pointerId, b); if (b) b._hit(); });
  env.on(env.root, 'pointermove', (e) => {
    if (!over.has(e.pointerId)) return;
    const b = barAt(e);
    if (b && b !== over.get(e.pointerId)) b._hit();
    over.set(e.pointerId, b);
  });
  const end = (e) => over.delete(e.pointerId);
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}

/* ═══════════════════ 7. Sea (fish and turtles) ═══════════════════ */
function Sea(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const kinds = ['🐠', '🐟', '🐡', '🐢', '🐠', '🐢', '🐬', '🐙', '🐳', '🐟'];
  const unit = () => clamp(Math.min(S.w, S.h) * 0.13, 70, 150);
  const fish = kinds.map((ch, i) => {
    const big = ch === '🐳' ? 1.5 : ch === '🐢' ? 1.2 : 1;
    const dir = Math.random() < 0.5 ? -1 : 1;
    return { ch, x: rand(0, S.w), y: rand(0.14, 0.72), size: big, dir, speed: rand(40, 85) * (ch === '🐢' ? 0.6 : 1), ph: rand(0, 6.28), boost: 0, spin: new Spring(0, 0.6, 0.5), sc: new Spring(1, 0.4, 0.4), i };
  });
  const crab = { ch: '🦀', x: S.w * 0.3, dir: 1, spin: new Spring(0, 0.6, 0.5), sc: new Spring(1, 0.4, 0.4), hop: new Spring(0, 0.5, 0.45) };
  const bubbles = [], ripples = [];
  const weeds = Array.from({ length: 7 }, (_, i) => ({ x: (i + 0.5) / 7, h: rand(0.12, 0.24), ph: rand(0, 6.28), col: pick(['#2f9e44', '#40c057', '#37b24d', '#66a80f']) }));
  const addBubbles = (x, y, n) => { for (let i = 0; i < n && bubbles.length < 160; i++) bubbles.push({ x: x + rand(-20, 20), y: y + rand(-10, 10), r: rand(4, 12), vy: rand(60, 140), ph: rand(0, 6) }); };
  const fy = (f, t) => f.y * S.h + Math.sin(t * 1.2 + f.ph) * 14;
  let T = 0;
  const hitCreature = (x, y) => {
    const U = unit();
    let best = null, bd = Infinity;
    for (const f of fish) {
      const dx = f.x - x, dy = fy(f, T) - y, d = Math.hypot(dx, dy);
      if (d < U * f.size * 0.7 + 30 && d < bd) { best = f; bd = d; }
    }
    const cy = S.h - S.h * 0.07 - U * 0.35 + crab.hop.v;
    const dc = Math.hypot(crab.x - x, cy - y);
    if (dc < U * 0.7 + 30 && dc < bd) best = crab;
    return best;
  };
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e);
    const f = hitCreature(p.x, p.y);
    if (f) {
      if (!reduced()) { f.spin.t += f.dir * 360; f.sc.vel += 9; }
      if (f === crab) { if (!reduced()) crab.hop.vel -= 900; crab.dir *= -1; Snd.hop(); }
      else { f.boost = 4; Snd.blub(); if (f.ch === '🐳') speak('elephant'); }
      addBubbles(p.x, p.y, 10);
    } else {
      ripples.push({ x: p.x, y: p.y, r: 10, life: 0.9 });
      Snd.splash(); addBubbles(p.x, p.y, 6);
    }
  });
  env.tick((dt, t) => {
    T = t; const U = unit();
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#7fdcff'); g.addColorStop(0.5, '#2aa5e0'); g.addColorStop(1, '#0e5fa3');
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    // light rays
    c.save(); c.globalAlpha = 0.08; c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { const x = ((i + 0.3) / 4) * S.w + Math.sin(t * 0.2 + i) * 30; c.beginPath(); c.moveTo(x - 30, 0); c.lineTo(x + 30, 0); c.lineTo(x + 140, S.h); c.lineTo(x + 40, S.h); c.fill(); }
    c.restore();
    // sand
    const sandY = S.h * 0.93;
    c.fillStyle = '#f2d38b'; c.beginPath(); c.moveTo(0, sandY);
    for (let x = 0; x <= S.w; x += 40) c.lineTo(x, sandY + Math.sin(x * 0.01) * 10);
    c.lineTo(S.w, S.h); c.lineTo(0, S.h); c.fill();
    // seaweed
    c.lineCap = 'round';
    for (const w of weeds) {
      const x = w.x * S.w, top = S.h * (0.93 - w.h), sway = reduced() ? 0 : Math.sin(t * 0.9 + w.ph) * 26;
      c.strokeStyle = w.col; c.lineWidth = 16;
      c.beginPath(); c.moveTo(x, S.h * 0.95); c.quadraticCurveTo(x - sway, (top + S.h) / 2, x + sway, top); c.stroke();
    }
    // creatures
    for (const f of fish) {
      f.spin.step(dt); f.sc.step(dt);
      f.boost = Math.max(0, f.boost - dt * 3);
      f.x += f.dir * f.speed * (1 + f.boost) * dt;
      const m = U * f.size;
      if (f.x > S.w + m) { f.x = -m; f.y = rand(0.14, 0.72); }
      if (f.x < -m) { f.x = S.w + m; f.y = rand(0.14, 0.72); }
      c.save(); c.translate(f.x, fy(f, t)); c.rotate(f.spin.v * Math.PI / 180);
      c.scale(-f.dir * f.sc.v, f.sc.v); // emoji face left; flip to swim right
      drawSprite(c, f.ch, m, 0, 0); c.restore();
    }
    crab.spin.step(dt); crab.sc.step(dt); crab.hop.step(dt);
    crab.x += crab.dir * 45 * dt;
    if (crab.x > S.w - U) crab.dir = -1; if (crab.x < U) crab.dir = 1;
    c.save(); c.translate(crab.x, S.h - S.h * 0.07 - U * 0.35 + crab.hop.v); c.rotate(crab.spin.v * Math.PI / 180); c.scale(crab.sc.v, crab.sc.v);
    drawSprite(c, crab.ch, U * 0.8, 0, 0); c.restore();
    // ambient bubbles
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

/* ═══════════════════ 8. Shape sorter ═══════════════════ */
function starPath() {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 20 : 47; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (52 + Math.sin(a) * r).toFixed(1); }
  return d + 'Z';
}
const SHAPES = [
  { id: 'circle', col: '#ff5d73', svg: '<circle cx="50" cy="50" r="44"/>' },
  { id: 'square', col: '#4d96ff', svg: '<rect x="8" y="8" width="84" height="84" rx="12"/>' },
  { id: 'tri', col: '#40c057', svg: '<path d="M50 8 L94 88 L6 88 Z" stroke-linejoin="round" stroke-width="8"/>' },
  { id: 'star', col: '#ffc53d', svg: `<path d="${starPath()}" stroke-linejoin="round" stroke-width="6"/>` },
];
function Shapes(env) {
  env.root.className = 'screen game shapes';
  const board = el('div', 'board', env.root);
  let size = 100, homes = [], holes = [];
  const items = SHAPES.map((sh, i) => {
    const hole = el('div', 'hole', env.root);
    hole.innerHTML = `<svg viewBox="0 0 100 100"><g class="glow" fill="none" stroke="#fff" stroke-width="10" opacity="0.8">${sh.svg}</g><g fill="rgba(70,35,10,0.55)" stroke="rgba(70,35,10,0.55)">${sh.svg}</g></svg>`;
    const node = el('div', 'shape', env.root);
    node.innerHTML = `<svg viewBox="0 0 100 100"><g transform="translate(0 4)" fill="rgba(0,0,0,0.18)" stroke="rgba(0,0,0,0.18)">${sh.svg}</g><g fill="${sh.col}" stroke="${sh.col}">${sh.svg}</g><g fill="rgba(255,255,255,0.35)" transform="translate(50 50) scale(0.45) translate(-62 -66)">${sh.svg}</g></svg>`;
    const m = new Mover(node);
    const hm = new Mover(hole);
    return { sh, i, hole, hm, node, m, slot: i, placed: false, drag: null, note: mtof([67, 72, 76, 79][i]) };
  });
  let order = shuffle([0, 1, 2, 3]);
  const layout = () => {
    const W = env.root.clientWidth, H = env.root.clientHeight;
    const portrait = H > W;
    size = Math.min(W / (portrait ? 5 : 6.2), H / 4.2);
    const bx = W * 0.06, by = Math.max(80, H * 0.1), bw = W * 0.88, bh = size * 1.6;
    Object.assign(board.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    holes = items.map((_, i) => ({ x: bx + bw * (i + 0.5) / 4, y: by + bh / 2 }));
    const hy = H - Math.max(size * 1.1, H * 0.22);
    homes = [0, 1, 2, 3].map((k) => ({ x: W * (k + 0.5) / 4, y: hy }));
    for (const it of items) {
      for (const n of [it.hole, it.node]) { n.style.width = size + 'px'; n.style.height = size + 'px'; }
      const hp = holes[it.i];
      it.hm.x.snap(hp.x - size / 2); it.hm.y.snap(hp.y - size / 2); it.hm.s.snap(1.1); it.hm.apply();
      const tp = it.placed ? hp : homes[order.indexOf(it.i)];
      if (!it.drag) { it.m.x.snap(tp.x - size / 2); it.m.y.snap(tp.y - size / 2); it.m.apply(); }
    }
  };
  layout();
  env.on(window, 'resize', () => requestAnimationFrame(layout));
  const center = (it) => ({ x: it.m.x.v + size / 2, y: it.m.y.v + size / 2 });
  const snapR = () => Math.min(env.root.clientWidth, env.root.clientHeight) * 0.3;

  const sendHome = (it, vx = 0, vy = 0) => {
    const hp = homes[order.indexOf(it.i)];
    it.m.x.cfg(0.75, 0.45); it.m.y.cfg(0.75, 0.45);
    it.m.x.t = hp.x - size / 2; it.m.y.t = hp.y - size / 2; it.m.x.vel = vx; it.m.y.vel = vy;
    it.m.s.cfg(0.6, 0.35); it.m.s.t = 1; it.m.kick();
  };
  const place = (it, vx, vy) => {
    const hp = holes[it.i];
    it.placed = true; it.node.classList.add('in');
    it.m.x.cfg(0.8, 0.35); it.m.y.cfg(0.8, 0.35);
    it.m.x.t = hp.x - size / 2; it.m.y.t = hp.y - size / 2; it.m.x.vel = vx; it.m.y.vel = vy;
    it.m.s.cfg(0.6, 0.4); it.m.s.t = 0.96; it.m.r.cfg(1, 0.4); it.m.r.t = 0; it.m.kick();
    it.hole.classList.remove('near');
    Snd.thunk(); setTimeout(() => Snd.bell(it.note, 0.2), 90);
    burst(env.root, hp.x, hp.y, ['✨', '⭐', '💖'], 6);
    if (items.every((x) => x.placed)) {
      setTimeout(() => { Snd.tada(); burst(env.root, env.root.clientWidth / 2, env.root.clientHeight / 2, ['🎉', '⭐', '🌟', '💖', '🎈'], 14, 300); }, 350);
      env.later(() => {
        order = shuffle([0, 1, 2, 3]);
        items.forEach((x, k) => setTimeout(() => {
          x.placed = false; x.node.classList.remove('in');
          x.m.y.vel -= 600; sendHome(x, 0, x.m.y.vel); Snd.hop();
        }, k * 140));
      }, 2400);
    }
  };
  env.on(env.root, 'pointerdown', (e) => {
    const n = e.target.closest('.shape'); if (!n) return;
    const it = items.find((x) => x.node === n);
    if (!it || it.placed || it.drag) return;
    try { n.setPointerCapture(e.pointerId); } catch (err) {}
    const p = pos(env, e);
    it.drag = { id: e.pointerId, ox: p.x - it.m.x.v, oy: p.y - it.m.y.v, sx: p.x, sy: p.y, moved: 0, hist: [{ t: performance.now(), x: p.x, y: p.y }] };
    n.classList.add('drag');
    it.m.x.snap(it.m.x.v); it.m.y.snap(it.m.y.v);
    it.m.s.cfg(0.7, 0.25); it.m.s.t = 1.12; it.m.kick();
    Snd.blip(it.note, 0.14);
  });
  env.on(env.root, 'pointermove', (e) => {
    const it = items.find((x) => x.drag && x.drag.id === e.pointerId); if (!it) return;
    const p = pos(env, e), d = it.drag;
    d.moved = Math.max(d.moved, Math.hypot(p.x - d.sx, p.y - d.sy));
    let tx = clamp(p.x - d.ox, -size * 0.2, env.root.clientWidth - size * 0.8), ty = clamp(p.y - d.oy, -size * 0.2, env.root.clientHeight - size * 0.8);
    const hp = holes[it.i], cx = tx + size / 2, cy = ty + size / 2;
    const dist = Math.hypot(hp.x - cx, hp.y - cy), R = snapR();
    if (dist < R) { const pull = (1 - dist / R) * 0.45; tx += (hp.x - cx) * pull; ty += (hp.y - cy) * pull; }
    it.hole.classList.toggle('near', dist < R);
    it.m.x.snap(tx); it.m.y.snap(ty); it.m.apply();
    const now = performance.now();
    d.hist.push({ t: now, x: p.x, y: p.y });
    while (d.hist.length > 2 && now - d.hist[0].t > 100) d.hist.shift();
  });
  const end = (e) => {
    const it = items.find((x) => x.drag && x.drag.id === e.pointerId); if (!it) return;
    const d = it.drag; it.drag = null; it.node.classList.remove('drag');
    const h = d.hist, a = h[0], b = h[h.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
    const vcap = (v) => clamp(v, -2200, 2200); // gentle hand-off; a toddler flick never throws a shape off screen
    const vx = vcap((b.x - a.x) / Math.max(dt, 0.04)), vy = vcap((b.y - a.y) / Math.max(dt, 0.04));
    if (d.moved < 12) { // a tap: hop and hint at the right hole
      it.m.jump(36); it.m.wiggle(8); Snd.hop();
      it.hm.pulse(0.25);
      it.hole.classList.add('near'); setTimeout(() => it.hole.classList.remove('near'), 700);
      it.m.s.cfg(0.6, 0.35); it.m.s.t = 1; it.m.kick();
      return;
    }
    const hp = holes[it.i], c0 = center(it);
    const proj = (v) => (v / 1000) * 0.99 / (1 - 0.99); // Apple's momentum projection, snappy rate
    const px = c0.x + proj(vx), py = c0.y + proj(vy);
    const near = Math.min(Math.hypot(hp.x - c0.x, hp.y - c0.y), Math.hypot(hp.x - px, hp.y - py));
    if (near < snapR()) place(it, vx * 0.5, vy * 0.5); else { it.hole.classList.remove('near'); sendHome(it, vx, vy); }
  };
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}

/* ═══════════════════ 9. Fireworks ═══════════════════ */
function Fireworks(env) {
  env.root.className = 'screen game';
  const S = makeCanvas(env), c = S.c;
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.8, 2.2), ph: rand(0, 6.28) }));
  const rockets = [], parts = [];
  const PAL = [['#ff5d8f', '#ffd1e0'], ['#ffd93d', '#fff6c2'], ['#6bcB77', '#d4ffd9'], ['#4dc3ff', '#d6f3ff'], ['#b18cff', '#efe6ff'], ['#ff9f43', '#ffe4c7']];
  const explode = (x, y) => {
    const [a, b] = pick(PAL);
    let n = reduced() ? 36 : 80;
    if (parts.length > 1100) n = 24;
    const ring = Math.random() < 0.35;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 6.283 + rand(-0.05, 0.05), sp = ring ? 260 : rand(60, 300);
      parts.push({ x, y, px: x, py: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: rand(1.1, 1.8), max: 1.8, col: Math.random() < 0.7 ? a : b, r: rand(2.5, 4.5) });
    }
    Snd.boom(); Snd.crackle();
  };
  env.on(env.root, 'pointerdown', (e) => {
    const p = pos(env, e);
    if (rockets.length > 14) { explode(p.x, p.y); return; }
    const sx = clamp(p.x + rand(-60, 60), 20, S.w - 20);
    rockets.push({ sx, sy: S.h + 10, tx: p.x, ty: p.y, t: 0, dur: rand(0.42, 0.55), x: sx, y: S.h });
    for (let i = 0; i < 8; i++) { const a = rand(0, 6.283), sp = rand(40, 120); parts.push({ x: p.x, y: p.y, px: p.x, py: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, max: 0.4, col: '#fff', r: 2.5 }); }
    Snd.whistle();
  });
  env.tick((dt, t) => {
    const g = c.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#0b0a2a'); g.addColorStop(1, '#2b1d5c');
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = g; c.fillRect(0, 0, S.w, S.h);
    for (const s of stars) { c.globalAlpha = reduced() ? 0.7 : 0.45 + 0.4 * Math.sin(t * 1.5 + s.ph); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x * S.w, s.y * S.h, s.r, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
    // hills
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
      if (k >= 1) { rockets.splice(i, 1); explode(r.tx, r.ty); }
    }
    const drag = Math.pow(0.12, dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
      p.vx *= drag; p.vy = p.vy * drag + 90 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const al = Math.min(1, p.life / p.max * 1.6);
      c.globalAlpha = al; c.strokeStyle = p.col; c.lineWidth = p.r * 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.px - p.vx * 0.03, p.py - p.vy * 0.03); c.lineTo(p.x, p.y); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  });
}

/* ═══════════════════ 10. Home screen + router ═══════════════════ */
const MINI_XYLO = '<svg viewBox="0 0 100 100">' + ['#ff4d4d', '#ff8c1a', '#ffd21a', '#5ccf4a', '#22b8cf', '#8f5cff'].map((c, i) => `<rect x="${6 + i * 15.5}" y="${12 + i * 5}" width="12" height="${76 - i * 10}" rx="5" fill="${c}"/>`).join('') + '</svg>';
const MINI_KEYS = '<svg viewBox="0 0 100 100">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${6 + (i % 3) * 31}" y="${6 + Math.floor(i / 3) * 31}" width="26" height="26" rx="7" fill="${KEY_COLORS[i % 8]}"/>`).join('') + '</svg>';
const MINI_SHAPES = '<svg viewBox="0 0 100 100"><circle cx="28" cy="28" r="20" fill="#ff5d73"/><rect x="54" y="8" width="40" height="40" rx="7" fill="#4d96ff"/><path d="M28 56 L50 94 L6 94 Z" fill="#40c057"/><g transform="translate(52 52) scale(0.44)"><path d="' + starPath() + '" fill="#ffc53d"/></g></svg>';

const GAMES = [
  { make: Animals, icon: '🐮', c: '#ffe0b3' },
  { make: Bubbles, icon: '🫧', c: '#cdeeff' },
  { make: Paint, icon: '🎨', c: '#ffd6e8' },
  { make: Peekaboo, icon: '🙈', c: '#fff1b8' },
  { make: Keys, svg: MINI_KEYS, c: '#3a3156' },
  { make: Xylophone, svg: MINI_XYLO, c: '#fff6df' },
  { make: Sea, icon: '🐠', c: '#9fdcff' },
  { make: Shapes, svg: MINI_SHAPES, c: '#e7f6d9' },
  { make: Fireworks, icon: '🎆', c: '#2a2160' },
];

const home = document.getElementById('home');
const stage = document.getElementById('stage');
const tilesEl = document.getElementById('tiles');
const exitBtn = document.getElementById('exit');
const exitRing = document.getElementById('exitRing');
let env = null, wakeLock = null;

const T = new Spring(0, 1, 0.42); let tRun = false;
function applyT() {
  const p = clamp(T.v, 0, 1), rm = reduced();
  stage.style.visibility = p > 0.002 ? 'visible' : 'hidden';
  stage.style.opacity = rm ? p : Math.min(1, p * 1.6);
  stage.style.transform = rm ? 'none' : `scale(${0.25 + 0.75 * T.v})`;
  home.style.transform = rm ? 'none' : `scale(${1 + 0.05 * p})`;
  home.style.opacity = 1 - p * 0.5;
}
function animateT(target) {
  T.cfg(1, 0.42); T.t = target;
  if (tRun) return; tRun = true;
  Loop.add((dt) => {
    T.step(dt); const done = T.rest; if (done) T.snap(T.t);
    applyT();
    if (done) {
      tRun = false;
      if (T.v === 0 && env) { env.destroy(); env = null; }
      return false;
    }
  });
}
function openGame(g, tile) {
  if (env) { env.destroy(); env = null; }
  const r = tile.getBoundingClientRect();
  stage.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  stage.style.visibility = 'visible';
  env = makeEnv(stage);
  g.make(env);
  exitBtn.classList.add('on');
  animateT(1);
  try { if (navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; w.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {}); } catch (e) {}
}
function goHome() {
  exitBtn.classList.remove('on');
  Snd.bye();
  animateT(0);
}

GAMES.forEach((g) => {
  const t = el('div', 'tile', tilesEl);
  t.style.setProperty('--c', g.c);
  if (g.svg) t.innerHTML = g.svg; else el('div', 'ico', t, g.icon);
  const m = new Mover(t);
  t.addEventListener('pointerdown', () => {
    if (env && T.t === 1) return;
    m.press(0.92); setTimeout(() => m.release(), 120);
    Snd.blip(660, 0.12);
    openGame(g, t);
  });
});

/* Parent exit: press and hold the corner button for 2 seconds. */
(() => {
  const CIRC = 138.2, HOLD = 2000;
  let holding = null, start = 0, p = 0;
  const draw = () => { exitRing.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1); };
  const stop = () => { holding = null; exitBtn.classList.remove('holding'); };
  exitBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (holding !== null) return;
    holding = e.pointerId; start = performance.now(); exitBtn.classList.add('holding');
    try { exitBtn.setPointerCapture(e.pointerId); } catch (err) {}
    Loop.add(function hold(dt) {
      if (holding === null) { // ease the ring back
        p = Math.max(0, p - dt * 3); draw(); return p > 0 ? undefined : false;
      }
      p = Math.min(1, (performance.now() - start) / HOLD); draw();
      if (p >= 1) { stop(); p = 0; draw(); goHome(); return false; }
    });
  });
  const end = (e) => { if (e.pointerId === holding) stop(); };
  exitBtn.addEventListener('pointerup', end);
  exitBtn.addEventListener('pointercancel', end);
  exitBtn.addEventListener('lostpointercapture', end);
})();

/* ═══════════════════ Toddler-proofing ═══════════════════ */
window.addEventListener('pointerdown', () => A.unlock(), true);
const no = (e) => { if (e.cancelable) e.preventDefault(); };
document.addEventListener('touchstart', no, { passive: false });
document.addEventListener('touchmove', no, { passive: false });
document.addEventListener('touchend', no, { passive: false });
['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((ev) => document.addEventListener(ev, no, { passive: false }));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (A.ctx && A.ctx.state !== 'running') A.ctx.resume().catch(() => {});
    if (env && !wakeLock && navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
  }
});

/* ═══════════════════ Offline ═══════════════════ */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
