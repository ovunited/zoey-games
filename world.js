/* Zoey's Games — shared "world": chapters (levels that change the activity), stickers, buddy, album. */
'use strict';

const MASCOT = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="112" rx="34" ry="6" fill="rgba(60,40,90,0.18)"/>
  <g><path d="M60 14 C92 14 108 40 108 66 C108 92 88 108 60 108 C32 108 12 92 12 66 C12 40 28 14 60 14Z" fill="#ffd23f"/>
  <path d="M60 14 C92 14 108 40 108 66 C108 70 107 74 106 78 C96 52 78 40 54 40 C38 40 24 46 14 56 C20 31 38 14 60 14Z" fill="#ffe27a"/>
  <path d="M52 12 C54 4 62 2 66 8 C62 8 58 10 56 14Z" fill="#ff9a2e"/>
  <ellipse cx="44" cy="60" rx="7" ry="9" fill="#2b1d33"/><ellipse cx="76" cy="60" rx="7" ry="9" fill="#2b1d33"/>
  <circle cx="46.5" cy="56.5" r="2.6" fill="#fff"/><circle cx="78.5" cy="56.5" r="2.6" fill="#fff"/>
  <path d="M54 72 L66 72 L60 80Z" fill="#ff9a2e" stroke="#ff9a2e" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="32" cy="74" r="7" fill="#ff8fa8" opacity="0.6"/><circle cx="88" cy="74" r="7" fill="#ff8fa8" opacity="0.6"/>
  <path d="M12 70 C2 62 2 50 10 46 C14 56 16 62 20 68Z" fill="#ffc21a"/>
  <path d="M108 70 C118 62 118 50 110 46 C106 56 104 62 100 68Z" fill="#ffc21a"/></g></svg>`;

/* A chapter gets its own layer + listeners/timers, all removed when the chapter ends. */
function makeSub(env) {
  const layer = el('div', 'chapter', env.root);
  const offs = [], ticks = [];
  const sub = {
    root: layer, alive: true, parent: env,
    on(t, ev, f, o) { t.addEventListener(ev, f, o); offs.push(() => t.removeEventListener(ev, f, o)); },
    tick(f) { const w = (dt, t) => (sub.alive ? f(dt, t) : false); ticks.push(w); Loop.add(w); },
    later(f, ms) { const id = setTimeout(() => { if (sub.alive && env.alive) f(); }, ms); offs.push(() => clearTimeout(id)); return id; },
    every(f, ms) { const id = setInterval(() => { if (sub.alive && env.alive) f(); }, ms); offs.push(() => clearInterval(id)); return id; },
    mover(n, o) { return env.mover(n, o); },
    destroy() { sub.alive = false; offs.forEach((f) => f()); ticks.forEach((f) => Loop.remove(f)); layer.remove(); },
  };
  return sub;
}

/* ═══════════════════ Stickers: earned per chapter, kept across sessions ═══════════════════ */
const STICKERS = [
  ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🐮', 'cow', 'Cow'], ['🐷', 'pig', 'Pig'], ['🦆', 'duck', 'Duck'], ['🐑', 'sheep', 'Sheep'],
  ['🐴', 'horse', 'Horse'], ['🐓', 'rooster', 'Rooster'], ['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'],
  ['🐯', 'tiger', 'Tiger'], ['🐻', 'bear', 'Bear'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'], ['🦓', 'zebra', 'Zebra'], ['🐭', 'mouse', 'Mouse'],
  ['🐥', 'chick', 'Chick'], ['🦜', 'parrot', 'Parrot'], ['🐝', 'bee', 'Bee'], ['🦃', 'turkey', 'Turkey'], ['🐐', 'goat', 'Goat'], ['🦭', 'seal', 'Seal'],
  ['🐳', 'whale', 'Whale'], ['🐬', null, 'Dolphin'], ['🐢', null, 'Turtle'], ['🐙', null, 'Octopus'], ['🐰', 'bunny', 'Bunny'], ['🐼', 'bear', 'Panda'],
  ['🦒', null, 'Giraffe'], ['🐧', 'chick', 'Penguin'], ['⭐', null, 'Star'], ['🌈', null, 'Rainbow'],
];
const Stickers = {
  KEY: 'zoey-stickers-v1',
  owned() { try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); } catch (e) { return []; } },
  save(list) { try { localStorage.setItem(this.KEY, JSON.stringify(list)); } catch (e) {} },
  next() {
    const have = new Set(this.owned());
    const free = STICKERS.map((_, i) => i).filter((i) => !have.has(i));
    return free.length ? pick(free) : randi(0, STICKERS.length - 1);
  },
  sayIt(i, delay = 0) {
    const [, snd, name] = STICKERS[i];
    Say.say(name + '!', { delay });
    if (snd) setTimeout(() => { lastVoice[snd] = 0; speak(snd); }, delay + 650);
  },
  /* Big sticker pops in the middle, says its name, then flies up to the stars. */
  award(env, done) {
    const i = this.next();
    const list = this.owned(); if (!list.includes(i)) { list.push(i); this.save(list); }
    const s = el('div', 'sticker-pop', env.root);
    s.innerHTML = `<span>${STICKERS[i][0]}</span>`;
    const m = env.mover(s, { s: 0, r: -20 });
    m.s.cfg(0.45, 0.5); m.r.cfg(0.5, 0.5); m.s.t = 1; m.r.t = 0; m.kick();
    Snd.sparkle(); Say.say('A sticker for you!', { delay: 150 }); this.sayIt(i, 1500);
    env.later(() => {
      const W = env.root.clientWidth;
      m.x.cfg(0.9, 0.5); m.y.cfg(0.9, 0.5); m.s.cfg(1, 0.45);
      m.x.t = W * 0.5 - 70; m.y.t = -env.root.clientHeight * 0.5 + 50; m.s.t = 0.25; m.o.cfg(1, 0.6); m.o.t = 0; m.kick();
    }, 2600);
    env.later(() => { s.remove(); if (done) done(); }, 3300);
  },
};

/* ═══════════════════ Buddy: the chick cheers, dances, and nudges ═══════════════════ */
function makeBuddy(env) {
  const b = el('div', 'buddy', env.root); b.innerHTML = MASCOT;
  const m = env.mover(b);
  env.on(b, 'pointerdown', (e) => { e.stopPropagation(); m.jump(34); m.wiggle(12); m.squash(0.3); Snd.hop(); });
  env.every(() => { m.jump(14); }, 6500);
  return {
    cheer() { m.jump(28); m.squash(0.3); },
    dance() { [0, 260, 520, 780, 1040].forEach((t, k) => env.later(() => { m.jump(36); m.r.cfg(0.4, 0.4); m.r.t = k % 2 ? 12 : -12; m.kick(); }, t)); env.later(() => { m.r.t = 0; m.kick(); }, 1400); },
    nudge() { m.wiggle(14); },
  };
}

/* ═══════════════════ Chapters: each level is a different activity ═══════════════════
   chapters: [{ goal: n | (loop) => n, intro: 'text' | (loop) => text|[parts], start(ctx) }]
   ctx: { sub, hud, buddy, loop, win(color) → true when the chapter is complete, busy() } */
function playChapters(env, chapters, opts = {}) {
  const hud = makeHud(env, 5);
  const buddy = makeBuddy(env);
  let ci = 0, loop = 0, sub = null, busy = false;
  const val = (v) => (typeof v === 'function' ? v(loop) : v);
  const begin = () => {
    const ch = chapters[ci % chapters.length];
    if (sub) sub.destroy();
    sub = makeSub(env); busy = false;
    hud.reset(val(ch.goal));
    const ctx = {
      sub, hud, buddy, loop, env,
      busy: () => busy,
      win(color = pick(Object.values(COLORS))) {
        if (busy) return false;
        const full = hud.add(color);
        buddy.cheer();
        if (full) { busy = true; finish(); }
        return full;
      },
    };
    window.__chapter = ctx; // test hook (harmless)
    ch.start(ctx);
    const intro = val(ch.intro);
    if (intro) Say.say(intro, { delay: opts.introDelay ?? 350, interrupt: false });
  };
  const finish = () => {
    env.later(() => {
      buddy.dance();
      celebrate(env, {
        line: pick(['All done, Zoey!', 'All done! Great job, Zoey!', 'All done!']),
        then: () => Stickers.award(env, () => {
          hud.levelUp(); ci++; if (ci % chapters.length === 0) loop++;
          begin();
        }),
      });
    }, 700);
  };
  begin();
  return { hud, buddy };
}

/* ═══════════════════ Album (home screen): her sticker collection ═══════════════════ */
function openAlbum(host) {
  const ov = el('div', 'album', host);
  const card = el('div', 'album-card', ov);
  const close = el('div', 'album-x', ov, '✕');
  const owned = new Set(Stickers.owned());
  const grid = el('div', 'album-grid', card);
  STICKERS.forEach(([ch], i) => {
    const s = el('div', 'album-slot' + (owned.has(i) ? ' got' : ''), grid, owned.has(i) ? ch : '');
    if (!owned.has(i)) return;
    const m = new Mover(s);
    s.addEventListener('pointerdown', (e) => { e.stopPropagation(); m.jump(24); m.wiggle(10); Stickers.sayIt(i); });
  });
  if (!owned.size) { const t = el('div', 'album-empty', card); t.innerHTML = '<span>⭐</span>'; }
  const mv = new Mover(card, { s: 0.6, o: 0 }); mv.s.cfg(0.7, 0.4); mv.o.cfg(1, 0.25); mv.s.t = 1; mv.o.t = 1; mv.kick();
  const shut = (e) => { e.stopPropagation(); ov.remove(); };
  close.addEventListener('pointerdown', shut);
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) shut(e); });
  Say.say(owned.size ? 'Look at your stickers!' : 'Play to win stickers!');
}
