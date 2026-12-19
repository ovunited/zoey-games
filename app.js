/* Zoey's Games — home screen, router, parent exit, toddler-proofing, offline. */
'use strict';

const GAMES = [
  { make: Animals, icon: '🐮', c: '#ffcf8a' },
  { make: Bubbles, icon: '🫧', c: '#9fdcff' },
  { make: Letters, icon: '🔤', c: '#ffd36e' },
  { make: Numbers, icon: '🔢', c: '#8fd3ff' },
  { make: Paint, icon: '🎨', c: '#ffb3d1' },
  { make: Peekaboo, icon: '🙈', c: '#ffe680' },
  { make: Feed, icon: '🥕', c: '#b8ec8f' },
  { make: Shapes, icon: '⭐', c: '#c9b8ff' },
  { make: Xylophone, icon: '🎵', c: '#ffb38a' },
  { make: Puzzle, icon: '🧩', c: '#8ee3d0' },
  { make: Balloons, icon: '🎈', c: '#ff9aa8' },
  { make: Sea, icon: '🐠', c: '#7fc8ff' },
  { make: Keys, icon: '🎹', c: '#a99bff' },
  { make: Fireworks, icon: '🎆', c: '#5b4bb5' },
];

const home = document.getElementById('home');
const stage = document.getElementById('stage');
const tilesEl = document.getElementById('tiles');
const exitBtn = document.getElementById('exit');
const exitRing = document.getElementById('exitRing');
let env = null, wakeLock = null;

home.insertAdjacentHTML('afterbegin', `<div class="scene-wrap">${scene('sky')}</div>`);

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
  Say.stop(); Snd.bye();
  animateT(0);
  if (pendingReload) setTimeout(() => location.reload(), 700);
}

/* Full screen: from the home-screen icon the app is already full screen. In a Safari tab, ask for
   full screen on the first tap (iPad Safari allows it inside a touch). */
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function goFullscreen() {
  if (STANDALONE || document.fullscreenElement || document.webkitFullscreenElement) return;
  const de = document.documentElement;
  try { const f = de.requestFullscreen || de.webkitRequestFullscreen; if (f) { const r = f.call(de); if (r && r.catch) r.catch(() => {}); } } catch (e) {}
}
// Browsers grant full screen on a finger *lift* (touchend / pointerup), not on touch-down.
window.addEventListener('pointerup', goFullscreen, true);
window.addEventListener('touchend', goFullscreen, true);

/* ── Home header: wordmark + mascot; parent corner: full screen + lock-in help ── */
const MASCOT = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="112" rx="34" ry="6" fill="rgba(60,40,90,0.18)"/>
  <g class="m-body"><path d="M60 14 C92 14 108 40 108 66 C108 92 88 108 60 108 C32 108 12 92 12 66 C12 40 28 14 60 14Z" fill="#ffd23f"/>
  <path d="M60 14 C92 14 108 40 108 66 C108 70 107 74 106 78 C96 52 78 40 54 40 C38 40 24 46 14 56 C20 31 38 14 60 14Z" fill="#ffe27a"/>
  <path d="M52 12 C54 4 62 2 66 8 C62 8 58 10 56 14Z" fill="#ff9a2e"/>
  <ellipse cx="44" cy="60" rx="7" ry="9" fill="#2b1d33"/><ellipse cx="76" cy="60" rx="7" ry="9" fill="#2b1d33"/>
  <circle cx="46.5" cy="56.5" r="2.6" fill="#fff"/><circle cx="78.5" cy="56.5" r="2.6" fill="#fff"/>
  <path d="M54 72 L66 72 L60 80Z" fill="#ff9a2e" stroke="#ff9a2e" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="32" cy="74" r="7" fill="#ff8fa8" opacity="0.6"/><circle cx="88" cy="74" r="7" fill="#ff8fa8" opacity="0.6"/>
  <path class="m-wing" d="M12 70 C2 62 2 50 10 46 C14 56 16 62 20 68Z" fill="#ffc21a"/>
  <path d="M108 70 C118 62 118 50 110 46 C106 56 104 62 100 68Z" fill="#ffc21a"/></g></svg>`;
const header = el('div', 'home-head', home);
const word = el('div', 'wordmark', header);
['Z', 'o', 'e', 'y'].forEach((ch, i) => {
  const l = el('span', '', word, ch); l.style.setProperty('--c', ['#ff4d5e', '#ff9a2e', '#3cc56b', '#3d8bff'][i]);
  const m = new Mover(l, { r: [-6, 4, -3, 6][i] });
  l.addEventListener('pointerdown', (e) => { e.stopPropagation(); m.jump(30); m.wiggle(8); Snd.bell(mtof([72, 76, 79, 84][i]), 0.16); });
});
const mascot = el('div', 'mascot', header); mascot.innerHTML = MASCOT;
const mm = new Mover(mascot);
mascot.addEventListener('pointerdown', (e) => { e.stopPropagation(); mm.jump(40); mm.wiggle(12); mm.squash(0.3); Snd.hop(); Say.say(pick(['Hooray!', 'Yay!'])); });

const corner = el('div', 'parent-corner', home);
const fsSupported = !STANDALONE && !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (fsSupported) {
  const fb = el('div', 'pbtn', corner); fb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  fb.addEventListener('pointerdown', (e) => e.stopPropagation());
  fb.addEventListener('pointerup', (e) => { e.stopPropagation(); goFullscreen(); });
}
const lb = el('div', 'pbtn', corner); lb.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const sheet = el('div', 'psheet', home);
sheet.innerHTML = `<div class="pcard"><h3>For grown-ups</h3>
  ${STANDALONE ? '' : '<p><b>Full screen:</b> Share → <b>Add to Home Screen</b>, then open Zoey from the icon. Or tap the ⛶ button.</p>'}
  <p><b>Lock her in:</b> triple-click the top button → <b>Start</b> (Guided Access). Triple-click again to end.</p>
  <p><b>Leave a game:</b> press and hold the house in the top-left corner for 1 second.</p>
  <p class="credit">Animal sounds: real recordings from Wikimedia Commons (CC0 / CC BY / CC BY-SA), credited in sfx/CREDITS.txt. Voice: Kokoro (open source).</p>
  <div class="pok">OK</div></div>`;
lb.addEventListener('pointerdown', (e) => { e.stopPropagation(); sheet.classList.add('on'); });
sheet.addEventListener('pointerdown', (e) => { e.stopPropagation(); sheet.classList.remove('on'); });

const tileMovers = [];
GAMES.forEach((g, i) => {
  const t = el('div', 'tile', tilesEl);
  t.style.setProperty('--c', g.c);
  el('div', 'ico', t, g.icon);
  const m = new Mover(t); tileMovers.push(m);
  t.addEventListener('pointerdown', () => {
    if (env && T.t === 1) return;
    m.press(0.92); setTimeout(() => m.release(), 120);
    Snd.blip(660, 0.12);
    goFullscreen();
    openGame(g, t);
  });
});

setInterval(() => {
  if (env || document.hidden || !tileMovers.length || reduced()) return;
  const m = pick(tileMovers); m.jump(22); m.wiggle(5);
  if (Math.random() < 0.3) { mm.jump(26); }
}, 3200);

/* Parent exit: press and hold the corner house for 1 second (a pink ring fills). A quick tap does nothing.
   iPadOS can cancel a long press near the edge, so cancels are ignored while a finger is still down. */
(() => {
  const CIRC = 138.2, HOLD = 1000;
  let holding = false, start = 0, p = 0;
  const draw = () => { exitRing.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1); };
  const finish = () => { if (!holding) return; holding = false; exitBtn.classList.remove('holding'); };
  const begin = () => {
    if (holding) return;
    holding = true; start = performance.now(); exitBtn.classList.add('holding');
    Loop.add(function hold(dt) {
      if (!holding) { p = Math.max(0, p - dt * 3); draw(); return p > 0 ? undefined : false; }
      p = Math.min(1, (performance.now() - start) / HOLD); draw();
      if (p >= 1) { holding = false; exitBtn.classList.remove('holding'); p = 0; draw(); goHome(); return false; }
    });
  };
  exitBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); begin(); });
  exitBtn.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); begin(); }, { passive: false });
  exitBtn.addEventListener('pointerup', finish);
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') finish(); });
  window.addEventListener('touchend', (e) => { if (![...e.touches].some((t) => exitBtn.contains(t.target))) finish(); }, true);
  window.addEventListener('touchcancel', (e) => { if (!e.touches.length) finish(); }, true);
})();

/* ═══════════════════ Toddler-proofing ═══════════════════ */
window.addEventListener('pointerdown', () => { A.unlock(); Say.prime(); }, true);
const no = (e) => { if (e.cancelable) e.preventDefault(); };
document.addEventListener('touchstart', no, { passive: false });
document.addEventListener('touchmove', no, { passive: false });
document.addEventListener('touchend', no, { passive: false });
['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((ev) => document.addEventListener(ev, no, { passive: false }));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (A.ctx && A.ctx.state !== 'running') A.ctx.resume().catch(() => {});
    if (env && !wakeLock && navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
  } else Say.stop();
});

/* ═══════════════════ Offline ═══════════════════ */
let pendingReload = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  // A new version took over: switch to it now if we're on the home screen, else when the parent goes home.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (!env) location.reload(); else pendingReload = true;
  });
}
