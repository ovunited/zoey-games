/* Zoey's Games — shared core: motion, sound, speech, levels, celebration, scenes. */
'use strict';

/* ═══════════════════ Utilities ═══════════════════ */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => RM.matches;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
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
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const COLORS = {
  red: '#ff4d5e', orange: '#ff9a2e', yellow: '#ffd23f', green: '#3cc56b',
  blue: '#3d8bff', purple: '#9b5de5', pink: '#ff6fb5', teal: '#16c2c2',
};
const COLOR_NAMES = Object.keys(COLORS);

/* ═══════════════════ One display-synced loop ═══════════════════ */
const Loop = {
  fns: new Set(), raf: 0, last: 0,
  add(f) { this.fns.add(f); this.kick(); },
  remove(f) { this.fns.delete(f); },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(Loop.frame); } },
  frame(t) {
    if (t - Loop.last < 15) { Loop.raf = requestAnimationFrame(Loop.frame); return; } // cap ~60 fps: half the work on 120 Hz screens
    const dt = Math.min(0.05, Math.max(0, (t - Loop.last) / 1000));
    Loop.last = t; Loop.raf = 0;
    for (const f of [...Loop.fns]) {
      try { if (f(dt, t / 1000) === false) Loop.fns.delete(f); } catch (e) { Loop.fns.delete(f); console.error(e); }
    }
    if (Loop.fns.size) Loop.raf = requestAnimationFrame(Loop.frame);
  },
};

/* ═══════════════════ Springs (damping ratio + response, Apple-style) ═══════════════════ */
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

/* Moves one element with independent x / y / scale / squash / rotation / opacity springs. */
class Mover {
  constructor(node, { x = 0, y = 0, s = 1, r = 0, o = 1, q = 1 } = {}) {
    this.el = node;
    this.x = new Spring(x); this.y = new Spring(y); this.s = new Spring(s); this.r = new Spring(r); this.o = new Spring(o);
    this.q = new Spring(q); // vertical squash multiplier (squash & stretch)
    this.all = [this.x, this.y, this.s, this.r, this.o, this.q];
    this.running = false; this.onFrame = null; this.dead = false;
    this.apply();
  }
  kick() {
    if (this.running || this.dead) return;
    this.running = true;
    Loop.add((dt) => {
      if (this.dead) { this.running = false; return false; }
      let rest = true;
      for (const s of this.all) { s.step(dt); if (!s.rest) rest = false; }
      if (rest) for (const s of this.all) s.snap(s.t);
      this.apply();
      if (this.onFrame) this.onFrame();
      if (rest) { this.running = false; return false; }
    });
  }
  apply() {
    const s = Math.max(0, this.s.v), q = Math.max(0.2, this.q.v);
    const st = this.el.style;
    st.transform = `translate3d(${this.x.v.toFixed(2)}px,${this.y.v.toFixed(2)}px,0) rotate(${this.r.v.toFixed(2)}deg) scale(${(s / Math.sqrt(q)).toFixed(4)},${(s * q).toFixed(4)})`;
    st.opacity = clamp(this.o.v, 0, 1).toFixed(3);
  }
  press(to = 0.88) { this.s.cfg(1, 0.16); this.s.t = to; this.kick(); }
  release() { this.s.cfg(0.55, 0.38); this.s.t = 1; this.kick(); }
  wiggle(amount = 12) { if (reduced()) return; this.r.cfg(0.22, 0.42); this.r.t = 0; this.r.vel += (Math.random() < 0.5 ? -1 : 1) * amount * 30; this.kick(); }
  jump(px = 40) { if (reduced()) return; this.y.cfg(0.45, 0.42); this.y.vel -= px * 14; this.kick(); }
  spin() { if (reduced()) return; this.r.cfg(0.9, 0.55); this.r.t += 360; this.kick(); }
  pulse(a = 0.3) { if (reduced()) return; this.s.cfg(0.35, 0.4); this.s.vel += a * 22; this.kick(); }
  squash(a = 0.35) { if (reduced()) return; this.q.cfg(0.3, 0.38); this.q.t = 1; this.q.vel -= a * 25; this.kick(); }
  stop() { this.dead = true; }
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
      this.awake();
    } catch (e) {}
  },
  idle: 0,
  awake() { // keep the audio engine running only while sounds play; it sleeps after 12 s of quiet
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    clearTimeout(this.idle);
    this.idle = setTimeout(() => { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }, 12000);
  },
  go(cost = 1) { if (!this.ctx || this.voices + cost > this.MAX) return false; this.awake(); return true; },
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
  bell(f, g = 0.22, t = 0) { if (!A.go(3)) return; A.tone(f, { d: 1.3, g, t }); A.tone(f * 2.76, { d: 0.5, g: g * 0.25, t }); A.tone(f * 5.4, { d: 0.18, g: g * 0.12, t }); },
  xylo(f, g = 0.32) { if (!A.go(3)) return; A.tone(f, { d: 1.0, g }); A.tone(f * 3.01, { d: 0.16, g: g * 0.35 }); A.tone(f * 6.2, { d: 0.05, g: g * 0.15 }); },
  marimba(f, g = 0.3) { if (!A.go(2)) return; A.tone(f, { d: 0.55, g }); A.tone(f * 4, { d: 0.07, g: g * 0.3 }); },
  pluck(f, g = 0.22) { if (!A.go(1)) return; A.tone(f, { type: 'triangle', d: 0.55, g, filter: { type: 'lowpass', f: f * 6, to: f * 1.5 } }); },
  boop(f, g = 0.28) { if (!A.go(1)) return; A.tone(f * 0.7, { curve: [[0.06, f]], d: 0.35, g }); },
  pop(r = 1) {
    if (!A.go(2)) return;
    const f = rand(520, 720) / clamp(r, 0.6, 1.8);
    A.tone(f * 1.7, { curve: [[0.08, f * 0.6]], d: 0.09, g: 0.32 });
    A.noise({ type: 'highpass', f: 3000, d: 0.03, g: 0.06 });
  },
  balloon() { if (!A.go(2)) return; A.noise({ type: 'highpass', f: 1200, d: 0.09, g: 0.3 }); A.tone(320, { curve: [[0.1, 90]], d: 0.12, g: 0.22 }); },
  blip(f = 880, g = 0.15) { if (!A.go(1)) return; A.tone(f, { curve: [[0.05, f * 1.25]], d: 0.12, g }); },
  hop() { if (!A.go(1)) return; A.tone(380, { curve: [[0.1, 720]], d: 0.14, g: 0.16 }); },
  splash() { if (!A.go(2)) return; A.noise({ f: 2200, to: 450, q: 0.8, a: 0.01, d: 0.4, g: 0.22 }); A.tone(650, { curve: [[0.05, 1400]], d: 0.06, g: 0.08 }); },
  blub() { if (!A.go(2)) return; A.tone(260, { curve: [[0.08, 640]], d: 0.1, g: 0.24 }); A.tone(340, { curve: [[0.08, 820]], d: 0.1, g: 0.18, t: 0.11 }); },
  whistle() { if (!A.go(1)) return; A.tone(480, { curve: [[0.5, 1500]], a: 0.05, h: 0.3, d: 0.15, g: 0.035 }); },
  boom() { if (!A.go(2)) return; A.noise({ type: 'lowpass', f: 700, to: 90, a: 0.005, d: 0.9, g: 0.32 }); A.tone(95, { curve: [[0.4, 42]], d: 0.5, g: 0.28 }); },
  crackle() { for (let i = 0; i < 7; i++) if (A.go(1)) A.noise({ type: 'highpass', f: 4500, d: 0.02, g: 0.045, t: 0.25 + Math.random() * 0.55 }); },
  whoosh() { if (!A.go(1)) return; A.noise({ f: 300, to: 2600, q: 1.2, a: 0.12, d: 0.4, g: 0.22 }); },
  chime() { [72, 76, 79, 84].forEach((m, i) => Snd.bell(mtof(m), 0.18, i * 0.1)); },
  tada() { [67, 72, 76, 79, 84, 88].forEach((m, i) => Snd.bell(mtof(m), 0.16, i * 0.09)); },
  fanfare() {
    if (!A.go(8)) return;
    [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36], [67, 0.56], [72, 0.7]].forEach(([m, t]) => {
      A.tone(mtof(m), { type: 'triangle', d: t > 0.6 ? 0.8 : 0.22, g: 0.14, t });
      A.tone(mtof(m + 12), { d: 0.3, g: 0.05, t });
    });
  },
  thunk() { if (!A.go(1)) return; A.tone(220, { curve: [[0.12, 120]], d: 0.16, g: 0.3 }); },
  munch() { for (let i = 0; i < 3; i++) if (A.go(2)) { A.noise({ type: 'lowpass', f: 1600, d: 0.06, g: 0.28, t: i * 0.13 }); A.tone(170, { curve: [[0.05, 120]], d: 0.06, g: 0.12, t: i * 0.13 }); } },
  hmm() { if (!A.go(2)) return; A.tone(330, { type: 'triangle', curve: [[0.15, 300]], a: 0.03, d: 0.2, g: 0.12 }); A.tone(300, { type: 'triangle', curve: [[0.15, 250]], a: 0.03, d: 0.25, g: 0.12, t: 0.22 }); },
  count(n) { Snd.bell(mtof(pentaMidi(n + 4, 60)), 0.16); },
  sparkle() { for (let i = 0; i < 4; i++) Snd.bell(mtof(pentaMidi(randi(8, 14), 60)), 0.06, i * 0.06); },
  bye() { if (!A.go(2)) return; A.tone(784, { d: 0.25, g: 0.12 }); A.tone(523, { d: 0.4, g: 0.12, t: 0.15 }); },
};

/* Gentle synthesised animal voices. */
const Voice = {
  cow() {
    A.tone(120, { type: 'sawtooth', curve: [[0.25, 138], [1.1, 92]], a: 0.12, h: 0.7, d: 0.4, g: 0.32, filter: { type: 'lowpass', f: 650, q: 3 } });
    A.tone(60, { type: 'square', curve: [[1.1, 46]], a: 0.15, h: 0.6, d: 0.4, g: 0.05, filter: { type: 'lowpass', f: 300 } });
  },
  dog() { for (const t of [0, 0.3]) { A.tone(420, { type: 'sawtooth', curve: [[0.04, 540], [0.15, 260]], a: 0.005, h: 0.04, d: 0.12, g: 0.3, t, filter: { type: 'lowpass', f: 1500 } }); A.noise({ f: 900, d: 0.08, g: 0.1, t }); } },
  cat() { A.tone(520, { type: 'sawtooth', curve: [[0.2, 820], [0.55, 620], [0.8, 470]], a: 0.06, h: 0.5, d: 0.3, g: 0.22, vib: 14, vibRate: 5, filter: { type: 'bandpass', f: 1800, q: 1.5 } }); },
  duck() { for (const t of [0, 0.22]) A.tone(290, { type: 'sawtooth', curve: [[0.12, 230]], a: 0.01, h: 0.07, d: 0.08, g: 0.36, t, filter: { type: 'bandpass', f: 1100, q: 5 } }); },
  sheep() { A.tone(380, { type: 'sawtooth', curve: [[0.7, 330]], a: 0.05, h: 0.55, d: 0.3, g: 0.28, vib: 26, vibRate: 8, filter: { type: 'bandpass', f: 1300, q: 2.5 } }); },
  goat() { A.tone(520, { type: 'sawtooth', curve: [[0.5, 470]], a: 0.04, h: 0.4, d: 0.25, g: 0.24, vib: 34, vibRate: 10, filter: { type: 'bandpass', f: 1600, q: 2.5 } }); },
  pig() { for (const t of [0, 0.24]) { A.tone(190, { type: 'square', curve: [[0.14, 140]], a: 0.01, h: 0.06, d: 0.1, g: 0.26, t, filter: { type: 'bandpass', f: 700, q: 4 } }); A.noise({ type: 'lowpass', f: 600, d: 0.12, g: 0.12, t }); } },
  horse() { A.tone(620, { type: 'sawtooth', curve: [[0.15, 920], [0.55, 520], [0.95, 340]], a: 0.03, h: 0.65, d: 0.3, g: 0.2, vib: 32, vibRate: 13, filter: { type: 'bandpass', f: 1400, q: 2 } }); },
  zebra() { [0, 0.18, 0.36].forEach((t, i) => A.tone(i % 2 ? 360 : 520, { type: 'sawtooth', a: 0.02, h: 0.1, d: 0.06, g: 0.2, t, filter: { type: 'bandpass', f: 1300, q: 2 } })); },
  rooster() {
    [[500, 0, 0.12], [720, 0.16, 0.12], [620, 0.32, 0.14], [900, 0.5, 0.5]].forEach(([f, t, h], i) =>
      A.tone(f, { type: 'sawtooth', curve: i === 3 ? [[0.5, 620]] : null, a: 0.02, h, d: 0.12, g: 0.18, t, filter: { type: 'bandpass', f: 1600, q: 2 } }));
  },
  hen() { for (let i = 0; i < 3; i++) A.tone(640, { type: 'sawtooth', curve: [[0.06, 520]], a: 0.005, h: 0.04, d: 0.05, g: 0.18, t: i * 0.14, filter: { type: 'bandpass', f: 1400, q: 3 } }); },
  bird() { for (let i = 0; i < 3; i++) A.tone(2400, { curve: [[0.06, 3600], [0.09, 2800]], a: 0.005, h: 0.04, d: 0.06, g: 0.16, t: i * 0.13 }); },
  chick() { for (let i = 0; i < 2; i++) A.tone(3000, { curve: [[0.08, 3900], [0.12, 3200]], a: 0.005, h: 0.05, d: 0.06, g: 0.14, t: i * 0.18 }); },
  parrot() { A.tone(1200, { type: 'sawtooth', curve: [[0.1, 1800], [0.25, 1000]], a: 0.01, h: 0.15, d: 0.1, g: 0.14, filter: { type: 'bandpass', f: 2000, q: 3 } }); A.tone(1800, { curve: [[0.15, 2600]], d: 0.15, g: 0.1, t: 0.35 }); },
  owl() { A.tone(420, { curve: [[0.08, 450], [0.3, 400]], a: 0.04, h: 0.15, d: 0.2, g: 0.25 }); A.tone(420, { curve: [[0.1, 455], [0.5, 390]], a: 0.04, h: 0.3, d: 0.25, g: 0.25, t: 0.55 }); },
  frog() { for (const t of [0, 0.3]) A.tone(140, { type: 'square', a: 0.01, h: 0.12, d: 0.08, g: 0.22, t, vib: 40, vibRate: 30, filter: { type: 'lowpass', f: 900 } }); },
  bear() { A.tone(110, { type: 'sawtooth', a: 0.1, h: 0.4, d: 0.3, g: 0.22, vib: 18, vibRate: 22, filter: { type: 'lowpass', f: 480 } }); },
  lion() { A.noise({ type: 'lowpass', f: 520, a: 0.12, h: 0.5, d: 0.5, g: 0.2 }); A.tone(90, { type: 'sawtooth', curve: [[0.4, 125], [1.1, 70]], a: 0.1, h: 0.6, d: 0.4, g: 0.16, vib: 14, vibRate: 20, filter: { type: 'lowpass', f: 420 } }); },
  tiger() { A.noise({ type: 'lowpass', f: 650, a: 0.05, h: 0.3, d: 0.3, g: 0.18 }); A.tone(120, { type: 'sawtooth', curve: [[0.3, 160], [0.7, 90]], a: 0.05, h: 0.35, d: 0.3, g: 0.16, vib: 20, vibRate: 24, filter: { type: 'lowpass', f: 520 } }); },
  monkey() { A.tone(480, { curve: [[0.12, 760]], d: 0.15, g: 0.18 }); A.tone(480, { curve: [[0.12, 760]], d: 0.15, g: 0.18, t: 0.2 }); A.tone(700, { curve: [[0.2, 1150]], a: 0.02, h: 0.1, d: 0.25, g: 0.18, t: 0.42 }); },
  elephant() { A.tone(400, { type: 'sawtooth', curve: [[0.25, 720], [0.8, 520]], a: 0.08, h: 0.5, d: 0.3, g: 0.2, vib: 10, vibRate: 6, filter: { type: 'bandpass', f: 1500, q: 2 } }); },
  mouse() { for (let i = 0; i < 2; i++) A.tone(2500, { curve: [[0.05, 3300], [0.1, 2600]], a: 0.005, h: 0.05, d: 0.05, g: 0.13, t: i * 0.16 }); },
  bee() { A.tone(180, { type: 'sawtooth', curve: [[0.3, 230], [0.7, 170]], a: 0.05, h: 0.6, d: 0.2, g: 0.13, vib: 10, vibRate: 40, filter: { type: 'bandpass', f: 600, q: 2 } }); },
  turkey() { A.tone(500, { type: 'sawtooth', a: 0.02, h: 0.4, d: 0.1, g: 0.16, vib: 70, vibRate: 18, filter: { type: 'bandpass', f: 1200, q: 2 } }); },
  seal() { for (const t of [0, 0.25]) A.tone(620, { type: 'sawtooth', curve: [[0.12, 300]], a: 0.01, h: 0.05, d: 0.08, g: 0.2, t, filter: { type: 'bandpass', f: 1000, q: 3 } }); },
  bunny() { for (let i = 0; i < 3; i++) A.tone(600 + i * 200, { curve: [[0.07, 900 + i * 200]], d: 0.09, g: 0.15, t: i * 0.1 }); },
  fish() { Snd.blub(); },
  whale() { A.tone(300, { curve: [[0.6, 520], [1.4, 260]], a: 0.2, h: 0.8, d: 0.4, g: 0.16, vib: 8, vibRate: 4 }); },
};
/* Real animal recordings (sfx/*.m4a, freely licensed, see sfx/CREDITS.txt); synthesised voice is only a fallback. */
const Sfx = {
  list: null, buf: {}, g: null,
  init() {
    if (this.list || !A.ctx) return this.list;
    this.list = fetch('sfx/index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((keys) => {
      keys.forEach((k) => fetch('sfx/' + k + '.m4a').then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => ab && new Promise((res) => { try { A.ctx.decodeAudioData(ab, res, () => res(null)); } catch (e) { res(null); } }))
        .then((b) => { if (b) this.buf[k] = b; }).catch(() => {}));
      return new Set(keys);
    });
    return this.list;
  },
  play(k) {
    const b = this.buf[k]; if (!b) return false;
    A.awake();
    if (!this.g) { this.g = A.ctx.createGain(); this.g.gain.value = 0.9; this.g.connect(A.out); }
    const trim = { monkey: 0.5, lion: 0.75, tiger: 0.75, elephant: 0.8 }[k]; // gentler for little ears
    const src = A.ctx.createBufferSource(); src.buffer = b;
    if (trim) { const g = A.ctx.createGain(); g.gain.value = trim; src.connect(g); g.connect(this.g); } else src.connect(this.g);
    src.start(A.ctx.currentTime + 0.01);
    return true;
  },
};
const lastVoice = {};
function speak(name) {
  const now = performance.now();
  if (!A.ctx || now - (lastVoice[name] || 0) < 250) return;
  lastVoice[name] = now;
  Sfx.init();
  if (Sfx.play(name)) return;
  if (A.go(4)) (Voice[name] || Voice.bunny)();
}

/* ═══════════════════ Voice: pre-recorded clips (Piper "lessac" voice), bundled and offline ═══════════════════ */
const Say = {
  buf: {}, pending: {}, cur: [], last: 0, until: 0, g: null, missing: new Set(),
  key(t) { return String(t).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '-'); },
  // Clips are decoded on first use (and kept), so memory and start-up work stay small.
  get(k) {
    if (this.buf[k]) return Promise.resolve(this.buf[k]);
    if (!this.pending[k]) {
      this.pending[k] = fetch('voice/' + k + '.m4a').then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => ab && new Promise((res) => { try { A.ctx.decodeAudioData(ab, res, () => res(null)); } catch (e) { res(null); } }))
        .then((b) => { if (b) this.buf[k] = b; else this.missing.add(k); return b; }).catch(() => { this.missing.add(k); return null; });
    }
    return this.pending[k];
  },
  load() { Sfx.init(); if (A.ctx) ['yay', 'hooray', 'great-job', 'one', 'two', 'three'].forEach((k) => this.get(k)); }, // warm a few
  prime() { this.load(); },
  out() { if (!this.g) { this.g = A.ctx.createGain(); this.g.gain.value = 1.4; this.g.connect(A.out); } return this.g; },
  say(text, { interrupt = true, delay = 0, polite = false } = {}) {
    if (!A.ctx) return;
    const parts = (Array.isArray(text) ? text : [text]).map((t) => this.key(t));
    const asked = performance.now();
    if (polite && (asked < this.until || asked - this.last < 900)) return;
    this.last = asked;
    const go = () => Promise.all(parts.map((k) => this.get(k))).then((bufs) => {
      if (performance.now() - asked > delay + 1500) return; // too late to be meaningful
      A.awake();
      if (interrupt) this.stop();
      let t = A.ctx.currentTime + 0.02;
      for (const b of bufs) {
        if (!b) continue;
        const src = A.ctx.createBufferSource(); src.buffer = b; src.connect(this.out()); src.start(t);
        this.cur.push(src); src.onended = () => { this.cur = this.cur.filter((x) => x !== src); };
        t += Math.max(0.1, b.duration - 0.08);
      }
      this.until = performance.now() + (t - A.ctx.currentTime) * 1000;
    });
    if (delay) setTimeout(go, delay); else go();
  },
  stop() { for (const s of this.cur) { try { s.stop(); } catch (e) {} } this.cur = []; this.until = 0; },
};
const PRAISE = ['Yay!', 'Well done, Zoey!', 'Hooray!', 'Great job!', 'Amazing!', 'You did it!', 'Super star!'];

/* ═══════════════════ Game environment helpers ═══════════════════ */
function makeEnv(root) {
  const offs = [], ticks = [], movers = [];
  return {
    root, alive: true,
    on(t, ev, f, o) { t.addEventListener(ev, f, o); offs.push(() => t.removeEventListener(ev, f, o)); },
    tick(f) { ticks.push(f); Loop.add(f); },
    later(f, ms) { const id = setTimeout(() => { if (this.alive) f(); }, ms); offs.push(() => clearTimeout(id)); return id; },
    every(f, ms) { const id = setInterval(() => { if (this.alive) f(); }, ms); offs.push(() => clearInterval(id)); return id; },
    mover(node, o) { const m = new Mover(node, o); movers.push(m); return m; },
    destroy() {
      this.alive = false;
      offs.forEach((f) => f()); ticks.forEach((f) => Loop.remove(f)); movers.forEach((m) => m.stop());
      root.innerHTML = ''; root.className = 'screen'; Say.stop();
    },
  };
}
function pos(env, e) { const r = env.root.getBoundingClientRect(); const k = env.root.clientWidth / (r.width || 1); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; }
function centerOf(node, env) {
  const r = node.getBoundingClientRect(), rr = env.root.getBoundingClientRect();
  const k = env.root.clientWidth / (rr.width || 1);
  return { x: (r.left - rr.left + r.width / 2) * k, y: (r.top - rr.top + r.height / 2) * k, w: r.width * k, h: r.height * k };
}

function makeCanvas(env, keep = false, parent) {
  const cv = el('canvas', 'fill', parent || env.root);
  const c = cv.getContext('2d');
  const S = { cv, c, w: 0, h: 0, dpr: 1, onresize: null };
  const fit = () => {
    const w = env.root.clientWidth, h = env.root.clientHeight;
    if (!w || !h || (w === S.w && h === S.h)) return;
    let copy = null;
    if (keep && S.w) { copy = document.createElement('canvas'); copy.width = cv.width; copy.height = cv.height; copy.getContext('2d').drawImage(cv, 0, 0); }
    S.dpr = Math.min(1.5, window.devicePixelRatio || 1); S.w = w; S.h = h;
    cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr);
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    if (S.onresize) S.onresize(copy);
  };
  S.fit = fit;
  fit();
  env.on(window, 'resize', () => requestAnimationFrame(fit));
  return S;
}

/* Paint something once into an offscreen canvas and blit it each frame (re-paints only on resize). */
function makeLayer(S, paint) {
  let cv = null, w = 0, h = 0;
  return () => {
    if (!cv || w !== S.w || h !== S.h) {
      cv = document.createElement('canvas'); w = S.w; h = S.h;
      cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr);
      const c = cv.getContext('2d'); c.scale(S.dpr, S.dpr); paint(c, w, h);
    }
    S.c.drawImage(cv, 0, 0, S.w, S.h);
  };
}
const bubbleSprites = new Map();
function bubbleSprite(hue, gold, strong) {
  const key = gold ? 'g' : (strong ? 's' : '') + String(Math.round(hue / 30) % 12);
  let cv = bubbleSprites.get(key);
  if (cv) return cv;
  const R = 64, P = 8, h = gold ? 48 : Math.round(hue / 30) * 30;
  cv = document.createElement('canvas'); cv.width = cv.height = (R + P) * 2;
  const c = cv.getContext('2d'), x = R + P, y = R + P;
  const rg = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
  if (gold) { rg.addColorStop(0, 'rgba(255,255,235,0.95)'); rg.addColorStop(0.6, 'rgba(255,214,80,0.55)'); rg.addColorStop(1, 'rgba(245,167,0,0.8)'); }
  else if (strong) { rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(0.45, `hsla(${h},90%,68%,0.8)`); rg.addColorStop(1, `hsla(${h},85%,48%,0.95)`); }
  else { rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(0.55, `hsla(${h},90%,85%,0.22)`); rg.addColorStop(1, `hsla(${(h + 60) % 360},90%,70%,0.55)`); }
  c.fillStyle = rg; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
  c.lineWidth = 4; c.strokeStyle = gold ? 'rgba(245,167,0,0.9)' : strong ? `hsla(${h},85%,40%,0.9)` : `hsla(${h},80%,70%,0.6)`; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x - R * 0.4, y - R * 0.45, R * 0.18, R * 0.1, -0.6, 0, 6.283); c.fill();
  bubbleSprites.set(key, cv);
  return cv;
}
const balloonSprites = new Map();
function balloonSprite(col) {
  let cv = balloonSprites.get(col);
  if (cv) return cv;
  const r = 60, W = r * 2 + 20, H = r * 2.4 + 20;
  cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), x = W / 2, y = r * 1.18 + 6;
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, col);
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 1.18, 0, 0, 6.283); c.fill();
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 8, y + r * 1.22); c.lineTo(x + 8, y + r * 1.22); c.lineTo(x, y + r * 1.1); c.fill();
  balloonSprites.set(col, cv);
  return cv;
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
  if (sprites.size > 400) sprites.clear();
  sprites.set(key, s);
  return s;
}
function drawSprite(c, ch, size, x, y) { const s = sprite(ch, size); c.drawImage(s.cv, x - s.box / 2, y - s.box / 2, s.box, s.box); }

function burst(parent, x, y, chars, n = 6, spread = 130) {
  if (parent.querySelectorAll('.pt').length > 90) return;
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

/* Big friendly number that springs up where something was counted. */
function bigNumber(env, n, x, y, color = '#ff6fb5') {
  if (env.root.querySelectorAll('.bignum').length > 6) env.root.querySelector('.bignum').remove();
  const s = el('div', 'bignum', env.root, String(n));
  x = clamp(x, 90, env.root.clientWidth - 90); y = clamp(y, 150, env.root.clientHeight - 60);
  s.style.left = x + 'px'; s.style.top = y + 'px';
  s.style.setProperty('--c', color);
  const m = env.mover(s, { s: 0.2, o: 1 });
  m.s.cfg(0.45, 0.42); m.s.t = 1; m.y.cfg(1, 1.1); m.y.t = -70; m.kick();
  env.later(() => { m.o.cfg(1, 0.35); m.o.t = 0; m.s.t = 1.15; m.kick(); }, 650);
  env.later(() => s.remove(), 1500);
}

/* ═══════════════════ Levels: progress dots, level stars, celebration ═══════════════════ */
function makeHud(env, goal = 10) {
  const bar = el('div', 'hud', env.root);
  const lvl = el('div', 'hud-level', env.root);
  let dots = [], count = 0, level = 1;
  const build = (n) => {
    goal = n; count = 0; bar.innerHTML = ''; dots = [];
    bar.style.setProperty('--n', n);
    for (let i = 0; i < n; i++) { const d = el('i', '', bar); dots.push({ d, m: env.mover(d) }); }
  };
  const drawLevel = () => {
    lvl.innerHTML = '';
    const stars = Math.min(level, 5);
    for (let i = 0; i < stars; i++) el('span', '', lvl, '⭐');
    if (level > 5) el('span', 'crown', lvl, '👑');
  };
  build(goal); drawLevel();
  return {
    get count() { return count; }, get goal() { return goal; }, get level() { return level; },
    get full() { return count >= goal; },
    add(color = '#ffc53d') {
      if (count >= goal) return false;
      const { d, m } = dots[count++];
      d.style.background = color; d.classList.add('on');
      m.s.snap(0.3); m.s.cfg(0.4, 0.45); m.s.t = 1; m.kick();
      return count >= goal;
    },
    reset(n = goal) { build(n); },
    levelUp() {
      level++; drawLevel();
      const last = lvl.lastChild; if (last) { const m = env.mover(last, { s: 0.2 }); m.s.cfg(0.4, 0.5); m.s.t = 1; m.kick(); }
      return level;
    },
    hide(v) { bar.style.visibility = lvl.style.visibility = v ? 'hidden' : ''; },
  };
}

function celebrate(env, { then, line } = {}) {
  const layer = el('div', 'party', env.root);
  const S = makeCanvas(env, false, layer), c = S.c;
  const star = el('div', 'party-star', layer, '⭐');
  const sm = env.mover(star, { s: 0, r: -40 });
  sm.s.cfg(0.45, 0.55); sm.r.cfg(0.6, 0.6); sm.s.t = 1; sm.r.t = 0; sm.kick();
  Snd.fanfare();
  Say.say(line || pick(PRAISE), { delay: 250 });
  const cols = Object.values(COLORS);
  const N = reduced() ? 40 : 150;
  const bits = Array.from({ length: N }, () => ({
    x: rand(0, S.w), y: rand(-S.h * 0.6, -10), vx: rand(-40, 40), vy: rand(140, 320),
    r: rand(0, 6.28), vr: rand(-6, 6), w: rand(10, 18), h: rand(6, 12), col: pick(cols),
  }));
  let t = 0;
  env.tick(function party(dt) {
    t += dt;
    c.clearRect(0, 0, S.w, S.h);
    for (const b of bits) {
      b.x += (b.vx + Math.sin(t * 3 + b.r) * 30) * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.col; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
    }
    if (t > 1.6 && !layer._fading) { layer._fading = true; sm.s.cfg(1, 0.35); sm.s.t = 0; sm.o.cfg(1, 0.3); sm.o.t = 0; sm.kick(); }
    if (t > 2.6) { layer.remove(); return false; }
  });
  env.later(() => { if (then) then(); }, 2300);
}

/* After a quiet spell, a little hand shows what to tap. */
function makeHint(env, getPoint, delay = 6000) {
  const h = el('div', 'hint', env.root, '👆');
  let last = performance.now();
  env.on(env.root, 'pointerdown', () => { last = performance.now(); h.classList.remove('show'); }, true);
  env.every(() => {
    if (performance.now() - last < delay) return;
    const p = getPoint();
    if (!p) { h.classList.remove('show'); return; }
    h.style.left = p.x + 'px'; h.style.top = p.y + 'px';
    h.classList.add('show');
  }, 800);
  return { poke() { last = performance.now(); h.classList.remove('show'); } };
}

/* ═══════════════════ Illustrated scene backgrounds (inline SVG, no files) ═══════════════════ */
function cloudsSvg(n = 4, y0 = 40, y1 = 260) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const y = rand(y0, y1), sc = rand(0.6, 1.2), dur = rand(70, 120), delay = -rand(0, dur);
    s += `<g transform="translate(${rand(-100, 1500).toFixed(0)} 0)"><g transform="translate(0 ${y}) scale(${sc})" fill="#fff" opacity="0.92">
      <ellipse cx="60" cy="30" rx="60" ry="26"/><circle cx="40" cy="18" r="26"/><circle cx="80" cy="12" r="32"/><circle cx="110" cy="26" r="22"/></g></g>`;
  }
  return s;
}
function sunSvg(x, y, r = 60) {
  let rays = '';
  for (let i = 0; i < 12; i++) { const a = i * 30; rays += `<rect x="${-6}" y="${-r - 34}" width="12" height="24" rx="6" transform="rotate(${a})"/>`; }
  return `<g transform="translate(${x} ${y})"><g fill="#ffd54a" opacity="0.85">${rays}</g>
    <circle r="${r}" fill="#ffd23f"/><circle r="${r}" fill="url(#sunShine)"/>
    <circle cx="-18" cy="-6" r="6" fill="#5b3a1a"/><circle cx="18" cy="-6" r="6" fill="#5b3a1a"/>
    <path d="M-20 14 Q0 32 20 14" stroke="#5b3a1a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="-32" cy="10" r="8" fill="#ff9a8a" opacity="0.6"/><circle cx="32" cy="10" r="8" fill="#ff9a8a" opacity="0.6"/></g>`;
}
const SCENE_DEFS = `<defs>
  <radialGradient id="sunShine" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient>
</defs>`;
function scene(kind) {
  const W = 1600, H = 1000;
  const sky = {
    meadow: ['#8fd3ff', '#d9f3ff'], garden: ['#ffd9ec', '#fff4d6'], jungle: ['#9fe3c9', '#e9fff2'],
    sky: ['#7cc8ff', '#e3f5ff'], picnic: ['#a8e0ff', '#f2fbff'], dusk: ['#ffb38a', '#ffe7c9'], night: ['#0b0a2a', '#2b1d5c'],
  }[kind] || ['#8fd3ff', '#d9f3ff'];
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  if (kind !== 'night') body += sunSvg(1380, 170, 70) + cloudsSvg(5);
  const hills = {
    meadow: ['#a6e07a', '#7cc95a', '#5fb446'], garden: ['#b9e98d', '#93d86b', '#77c457'],
    jungle: ['#5cc28a', '#3aa772', '#2a8f60'], sky: ['#c4ef9f', '#a3e07c', '#86cf62'],
    picnic: ['#b5e68a', '#8fd469', '#6fbf4f'], dusk: ['#f7c27d', '#e7a65f', '#cf8a49'], night: ['#231a4d', '#1a1340', '#120d33'],
  }[kind] || ['#a6e07a', '#7cc95a', '#5fb446'];
  body += `<path d="M0 ${H * 0.62} C 300 ${H * 0.5}, 600 ${H * 0.66}, 900 ${H * 0.58} S 1400 ${H * 0.5}, 1600 ${H * 0.6} V${H} H0Z" fill="${hills[0]}"/>`;
  body += `<path d="M0 ${H * 0.74} C 400 ${H * 0.64}, 800 ${H * 0.8}, 1200 ${H * 0.7} S 1500 ${H * 0.68}, 1600 ${H * 0.72} V${H} H0Z" fill="${hills[1]}"/>`;
  body += `<path d="M0 ${H * 0.86} C 500 ${H * 0.8}, 1000 ${H * 0.92}, 1600 ${H * 0.84} V${H} H0Z" fill="${hills[2]}"/>`;
  if (kind === 'meadow' || kind === 'picnic') {
    for (let i = 0; i < 16; i++) { const x = rand(0, W), y = rand(H * 0.76, H * 0.98); body += `<g transform="translate(${x} ${y})"><circle r="9" fill="${pick(['#fff', '#ffd23f', '#ff8fc6'])}"/><circle r="4" fill="#ffb02e"/></g>`; }
    body += `<g stroke="#c98b52" stroke-width="10" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<line x1="${60 + i * 60}" y1="${H * 0.6}" x2="${60 + i * 60}" y2="${H * 0.7}"/>`).join('')}<line x1="40" y1="${H * 0.63}" x2="580" y2="${H * 0.63}"/></g>`;
  }
  if (kind === 'jungle') {
    for (let i = 0; i < 6; i++) { const x = i * 300 + rand(-40, 40); body += `<g transform="translate(${x} ${H * 0.62})"><rect x="-10" y="-160" width="20" height="170" rx="10" fill="#8a5a3b"/><ellipse cx="-50" cy="-170" rx="70" ry="26" fill="#2f9e66" transform="rotate(-20 -50 -170)"/><ellipse cx="50" cy="-170" rx="70" ry="26" fill="#3cb878" transform="rotate(20 50 -170)"/><ellipse cx="0" cy="-190" rx="26" ry="60" fill="#2a8f60"/></g>`; }
  }
  if (kind === 'night') {
    for (let i = 0; i < 70; i++) body += `<circle opacity="${rand(0.4, 1).toFixed(2)}" cx="${rand(0, W)}" cy="${rand(0, H * 0.6)}" r="${rand(1, 3)}" fill="#fff"/>`;
    body += `<circle cx="1350" cy="160" r="60" fill="#fff6d6"/><circle cx="1375" cy="145" r="58" fill="${sky[0]}"/>`;
  }
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENE_DEFS}
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>${body}</svg>`;
}
function addScene(env, kind) { const wrap = el('div', 'scene-wrap', env.root); wrap.innerHTML = scene(kind); return wrap; }

/* Shared drag helper: 1:1 tracking with grab offset, short velocity history, capped hand-off. */
function makeDrag(env, { find, onStart, onMove, onEnd, tapSlop = 12 }) {
  const drags = new Map();
  env.on(env.root, 'pointerdown', (e) => {
    const item = find(e); if (!item || item.dragging) return;
    try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
    const p = pos(env, e);
    const d = { item, sx: p.x, sy: p.y, moved: 0, hist: [{ t: performance.now(), x: p.x, y: p.y }] };
    item.dragging = true; drags.set(e.pointerId, d);
    onStart(item, p, d);
  });
  env.on(env.root, 'pointermove', (e) => {
    const d = drags.get(e.pointerId); if (!d) return;
    const p = pos(env, e);
    d.moved = Math.max(d.moved, Math.hypot(p.x - d.sx, p.y - d.sy));
    const now = performance.now(); d.hist.push({ t: now, x: p.x, y: p.y });
    while (d.hist.length > 2 && now - d.hist[0].t > 100) d.hist.shift();
    onMove(d.item, p, d);
  });
  const end = (e) => {
    const d = drags.get(e.pointerId); if (!d) return;
    drags.delete(e.pointerId); d.item.dragging = false;
    const h = d.hist, a = h[0], b = h[h.length - 1], dt = Math.max(0.04, (b.t - a.t) / 1000);
    const cap = (v) => clamp(v, -2000, 2000);
    onEnd(d.item, { vx: cap((b.x - a.x) / dt), vy: cap((b.y - a.y) / dt), tap: d.moved < tapSlop }, d);
  };
  env.on(env.root, 'pointerup', end); env.on(env.root, 'pointercancel', end);
}
const project = (v) => (v / 1000) * 0.99 / (1 - 0.99); // Apple's momentum projection (snappy rate)
