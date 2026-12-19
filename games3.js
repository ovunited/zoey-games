/* Zoey's Games — ABC and 123. Odd levels explore new letters/numbers, even levels "find it". */
'use strict';

const ABC = [
  ['A', 'apple', '🍎'], ['B', 'ball', '⚽'], ['C', 'cat', '🐱'], ['D', 'dog', '🐶'], ['E', 'elephant', '🐘'], ['F', 'fish', '🐟'],
  ['G', 'giraffe', '🦒'], ['H', 'house', '🏠'], ['I', 'ice cream', '🍦'], ['J', 'juice', '🧃'], ['K', 'kite', '🪁'], ['L', 'lion', '🦁'],
  ['M', 'monkey', '🐵'], ['N', 'nut', '🥜'], ['O', 'owl', '🦉'], ['P', 'pig', '🐷'], ['Q', 'queen', '👸'], ['R', 'rainbow', '🌈'],
  ['S', 'sun', '☀️'], ['T', 'turtle', '🐢'], ['U', 'umbrella', '☂️'], ['V', 'van', '🚐'], ['W', 'whale', '🐳'], ['X', 'xylophone', '🎹'],
  ['Y', 'yo-yo', '🪀'], ['Z', 'zebra', '🦓'],
];
const ABC_SOUNDS = { cat: 'cat', dog: 'dog', elephant: 'elephant', fish: 'fish', lion: 'lion', monkey: 'monkey', owl: 'owl', pig: 'pig', whale: 'whale', zebra: 'zebra' };
const LETTER_COLS = ['#ff4d5e', '#ff9a2e', '#f5b800', '#3cc56b', '#3d8bff', '#9b5de5', '#ff6fb5', '#16c2c2'];
const ARROW = '<svg viewBox="0 0 60 60"><path d="M22 14 L40 30 L22 46" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ═══════════════════ 13. ABC ═══════════════════ */
function Letters(env) {
  env.root.className = 'screen game abc';
  addScene(env, 'garden');
  const hud = makeHud(env, 5);
  const area = el('div', 'abc-area', env.root);
  let level = 1, idx = 0, busy = false, heard = new Set(), learned = 5, nodes = [], target = 0, targets = [];
  const phrase = (i) => `${ABC[i][0]} is for ${ABC[i][1]}!`;
  const col = (i) => LETTER_COLS[i % LETTER_COLS.length];

  /* Explore: one big card at a time. */
  const explore = (from) => {
    area.innerHTML = ''; nodes = []; idx = from; heard = new Set();
    hud.reset(5);
    const card = el('div', 'lcard', area);
    const big = el('div', 'lbig', card); const pic = el('div', 'lpic', card);
    const next = el('div', 'lnext', area); next.innerHTML = ARROW;
    const cm = env.mover(card, { s: 0 }), bm = env.mover(big), pm = env.mover(pic), nm = env.mover(next, { s: 0 });
    const show = (dir) => {
      const [L, , e] = ABC[idx % 26];
      big.innerHTML = `${L}<small>${L.toLowerCase()}</small>`; big.style.color = col(idx);
      pic.textContent = e; card.style.setProperty('--c', col(idx));
      cm.x.snap(dir * env.root.clientWidth * 0.6); cm.s.snap(dir ? 1 : 0); cm.o.snap(dir ? 0 : 1); cm.apply();
      cm.x.cfg(0.8, 0.45); cm.s.cfg(0.55, 0.45); cm.o.cfg(1, 0.3); cm.x.t = 0; cm.s.t = 1; cm.o.t = 1; cm.kick();
      nm.s.cfg(1, 0.3); nm.s.t = heard.has(idx) ? 1 : 0; nm.kick();
      next.classList.remove('ready'); shownAt = performance.now();
    };
    const goNext = () => {
      Snd.whoosh();
      cm.x.cfg(1, 0.3); cm.x.t = -env.root.clientWidth * 0.7; cm.o.t = 0; cm.kick();
      idx++; env.later(() => show(1), 220);
    };
    let shownAt = 0;
    const tapCard = () => {
      if (busy) return;
      // a second tap (after the letter was heard) moves on — toddlers don't need to find the arrow
      if (heard.has(idx) && performance.now() - shownAt > 1200) { goNext(); return; }
      Say.say(phrase(idx % 26)); shownAt = performance.now();
      const word = ABC[idx % 26][1];
      if (ABC_SOUNDS[word]) setTimeout(() => speak(ABC_SOUNDS[word]), 1500); // C is for cat… meow!
      bm.press(0.9); setTimeout(() => bm.release(), 120); bm.wiggle(10); pm.jump(50); pm.squash(0.3);
      Snd.bell(mtof(pentaMidi(idx % 10, 67)), 0.12);
      const p = centerOf(card, env); burst(env.root, p.x, p.y, ['✨', '⭐', '💖'], 5);
      if (!heard.has(idx)) {
        heard.add(idx);
        if (hud.add(col(idx))) {
          busy = true;
          env.later(() => celebrate(env, {
            line: pick(['You learned five letters!', 'Hooray, Zoey!', 'Great job!']),
            then: () => { level = hud.levelUp(); busy = false; learned = Math.min(26, idx + 1); findRound(); },
          }), 1500);
          return;
        }
      }
      env.later(() => { nm.s.cfg(0.45, 0.45); nm.s.t = 1; nm.kick(); next.classList.add('ready'); }, 900);
    };
    env.on(card, 'pointerdown', tapCard);
    env.on(next, 'pointerdown', (e) => {
      e.stopPropagation(); if (busy || !heard.has(idx)) return;
      nm.press(0.85); setTimeout(() => nm.release(), 120); goNext();
    });
    show(0);
    nodes = [card, next];
    area._hint = () => (heard.has(idx) ? centerOf(next, env) : centerOf(card, env));
  };

  /* Find: "Find the letter B!" among 2–3 big bubbles. */
  const findRound = () => {
    area.innerHTML = ''; nodes = [];
    const pool = Array.from({ length: learned }, (_, i) => i);
    targets = shuffle(pool).slice(0, 5); target = 0;
    hud.reset(targets.length);
    askNext();
  };
  const askNext = () => {
    area.innerHTML = '';
    const t = targets[target];
    const n = level <= 2 ? 2 : 3;
    const others = shuffle(Array.from({ length: Math.max(learned, n + 2) }, (_, i) => i % 26).filter((i) => i !== t)).slice(0, n - 1);
    const row = el('div', 'lchoices', area);
    nodes = shuffle([t, ...others]).map((i, k) => {
      const b = el('div', 'lbubble', row);
      b.innerHTML = `${ABC[i][0]}<small>${ABC[i][0].toLowerCase()}</small>`;
      b.style.setProperty('--c', col(i));
      const m = env.mover(b, { s: 0 });
      env.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 100 + k * 90);
      env.on(b, 'pointerdown', () => {
        if (busy) return;
        if (i === t) {
          busy = true;
          m.pulse(0.4); m.jump(40); Snd.chime(); Say.say(phrase(i));
          const p = centerOf(b, env); burst(env.root, p.x, p.y, [ABC[i][2], '✨', '⭐'], 8, 170);
          const full = hud.add(col(i));
          env.later(() => {
            if (full) celebrate(env, { then: () => { level = hud.levelUp(); busy = false; explore(learned % 26); Say.say("Let's learn letters!", { delay: 200 }); } });
            else { busy = false; target++; askNext(); }
          }, 1800);
        } else {
          m.wiggle(12); Snd.hmm(); Say.say(ABC[i][0] + '!');
          env.later(() => Say.say(`Find the letter ${ABC[t][0]}!`, { polite: false }), 900);
        }
      });
      return b;
    });
    Say.say(`Find the letter ${ABC[t][0]}!`, { delay: 350 });
    area._hint = () => { const b = nodes.find((x) => x.textContent.startsWith(ABC[t][0])); return b && centerOf(b, env); };
  };

  explore(0);
  Say.say("Let's learn letters!", { delay: 200 });
  makeHint(env, () => area._hint && area._hint(), 6000);
}

/* ═══════════════════ 14. 123 ═══════════════════ */
const COUNT_THINGS = [['🦆', 'duck'], ['🐶', 'dog'], ['🐱', 'cat'], ['🐷', 'pig'], ['🐮', 'cow'], ['🐸', 'frog'], ['🐥', 'chick'], ['🐑', 'sheep'], ['🐴', 'horse'], ['🐝', 'bee']];
function Numbers(env) {
  env.root.className = 'screen game num';
  addScene(env, 'meadow');
  const hud = makeHud(env, 5);
  const area = el('div', 'num-area', env.root);
  let level = 1, busy = false, curSound = null, lastFill = 0, seq = [], si = 0, n = 1, filled = 0, slots = [], numEl = null, nm = null, targets = [], ti = 0;
  const col = (k) => LETTER_COLS[k % LETTER_COLS.length];
  const seqFor = (lv) => {
    const block = Math.floor((lv - 1) / 2) % 3;
    return block === 0 ? [1, 2, 3, 4, 5] : block === 1 ? [6, 7, 8, 9, 10] : shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 5);
  };

  /* Explore: tap to fill N spots, counting out loud. */
  const explore = () => { seq = seqFor(level); si = 0; hud.reset(seq.length); showNumber(); };
  const showNumber = () => {
    area.innerHTML = ''; n = seq[si]; filled = 0;
    const left = el('div', 'ncard', area);
    numEl = el('div', 'nbig', left, String(n)); numEl.style.color = col(n);
    nm = env.mover(left, { s: 0 }); nm.s.cfg(0.5, 0.45); nm.s.t = 1; nm.kick();
    const tray = el('div', 'ntray', area); tray.dataset.n = n;
    const [thing, thingSound] = COUNT_THINGS[(n - 1) % COUNT_THINGS.length]; curSound = thingSound;
    slots = Array.from({ length: n }, (_, k) => {
      const s = el('div', 'nslot', tray); const it = el('span', '', s, thing);
      const m = env.mover(it, { s: 0 });
      return { s, it, m, k };
    });
    Say.say('Count with me!', { delay: 250 });
    area._hint = () => { const sl = slots[filled]; return sl ? centerOf(sl.s, env) : null; };
  };
  const fill = () => {
    if (busy || filled >= n || performance.now() - lastFill < 650) return; // one at a time, so every number is heard
    lastFill = performance.now();
    const sl = slots[filled++];
    sl.m.s.cfg(0.45, 0.42); sl.m.s.t = 1; sl.m.kick(); sl.s.classList.add('on');
    Snd.count(filled);
    Say.say(NUM_WORDS[filled] + '!');
    if (curSound) setTimeout(() => { lastVoice[curSound] = 0; speak(curSound); }, 420); // each duck quacks as it's counted
    const p = centerOf(sl.s, env); bigNumber(env, filled, p.x, p.y - 40, col(filled));
    if (filled === n) {
      busy = true;
      env.later(() => {
        nm.pulse(0.35); nm.wiggle(10); Snd.chime();
        slots.forEach((x, k) => env.later(() => x.m.jump(30), k * 70));
        const c = centerOf(numEl, env); burst(env.root, c.x, c.y, ['✨', '⭐', '🎉'], 8, 180);
        const full = hud.add(col(n));
        env.later(() => {
          if (full) celebrate(env, { line: pick(['You counted them all!', 'Hooray, Zoey!', 'Great counting!']), then: () => { level = hud.levelUp(); busy = false; findRound(); } });
          else { busy = false; si++; showNumber(); }
        }, 1500);
      }, 550);
    }
  };

  /* Find: "Find the number four!" among 3 number cards with dots. */
  const findRound = () => { targets = shuffle(seqFor(level - 1)).slice(0, 4); ti = 0; hud.reset(targets.length); askNext(); };
  const dots = (k) => '<i></i>'.repeat(k);
  const askNext = () => {
    area.innerHTML = '';
    const t = targets[ti];
    const pool = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => x !== t && Math.abs(x - t) <= 4)).slice(0, 2);
    const row = el('div', 'nchoices', area);
    const cards = shuffle([t, ...pool]).map((k, j) => {
      const b = el('div', 'nchoice', row);
      b.innerHTML = `<b>${k}</b><span class="dots">${dots(k)}</span>`;
      b.style.setProperty('--c', col(k));
      const m = env.mover(b, { s: 0 });
      env.later(() => { m.s.cfg(0.5, 0.45); m.s.t = 1; m.kick(); }, 100 + j * 90);
      env.on(b, 'pointerdown', () => {
        if (busy) return;
        if (k === t) {
          busy = true; m.pulse(0.4); m.jump(40); Snd.chime(); Say.say(NUM_WORDS[k] + '!');
          const p = centerOf(b, env); burst(env.root, p.x, p.y, ['⭐', '✨', '🎉'], 8, 170);
          const full = hud.add(col(k));
          env.later(() => {
            if (full) celebrate(env, { then: () => { level = hud.levelUp(); busy = false; explore(); Say.say("Let's count!", { delay: 200 }); } });
            else { busy = false; ti++; askNext(); }
          }, 1500);
        } else { m.wiggle(12); Snd.hmm(); Say.say(NUM_WORDS[k] + '!'); env.later(() => Say.say(`Find the number ${NUM_WORDS[t]}!`), 900); }
      });
      b._k = k;
      return b;
    });
    Say.say(`Find the number ${NUM_WORDS[t]}!`, { delay: 350 });
    area._hint = () => { const b = cards.find((x) => x._k === t); return b && centerOf(b, env); };
  };

  env.on(env.root, 'pointerdown', (e) => {
    if (e.target.closest('.nchoice')) return;
    if (area.querySelector('.ntray')) fill();
  });
  explore();
  Say.say("Let's count!", { delay: 100 });
  makeHint(env, () => area._hint && area._hint(), 6000);
}
