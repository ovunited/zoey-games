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
const exitOk = document.getElementById('exitOk');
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
  exitBtn.classList.remove('on'); exitOk.classList.remove('on');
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

/* Parent card on the tiles screen (small print for grown-ups; Zoey can't read it). */
(() => {
  let dismissed = false;
  try { dismissed = localStorage.getItem('zoey-tip-v1') === '1'; } catch (e) {}
  if (dismissed && STANDALONE) return;
  const card = el('div', 'parent-tip', home); home.classList.add('has-tip');
  card.innerHTML = (STANDALONE ? '' : '<p><b>Full screen:</b> Share <span class="ic">⬆︎</span> → <b>Add to Home Screen</b>, then open Zoey from the icon.</p>')
    + '<p><b>Lock her in:</b> triple-click the top button → <b>Start</b> (Guided Access). To exit a game: hold the corner house.</p>';
  const x = el('div', 'tip-x', card, '✕');
  x.addEventListener('pointerdown', (e) => { e.stopPropagation(); card.remove(); home.classList.remove('has-tip'); try { localStorage.setItem('zoey-tip-v1', '1'); } catch (err) {} });
})();

GAMES.forEach((g, i) => {
  const t = el('div', 'tile', tilesEl);
  t.style.setProperty('--c', g.c);
  const ico = el('div', 'ico', t, g.icon);
  ico.style.animationDelay = `-${(i * 0.43).toFixed(2)}s`;
  const m = new Mover(t);
  t.addEventListener('pointerdown', () => {
    if (env && T.t === 1) return;
    m.press(0.92); setTimeout(() => m.release(), 120);
    Snd.blip(660, 0.12);
    goFullscreen();
    openGame(g, t);
  });
});

/* Parent exit, two ways, neither of which a single toddler tap can trigger:
   1) press and hold the corner house for 1.5 s (a pink ring fills), or
   2) tap the corner house, then tap the small house that appears in the opposite corner. */
(() => {
  const CIRC = 138.2, HOLD = 1500;
  let holding = false, start = 0, p = 0, okTimer = 0;
  const draw = () => { exitRing.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1); };
  const finish = () => { if (!holding) return; holding = false; exitBtn.classList.remove('holding'); };
  const begin = () => {
    if (holding) return;
    holding = true; start = performance.now(); exitBtn.classList.add('holding');
    exitOk.classList.add('on'); clearTimeout(okTimer); okTimer = setTimeout(() => exitOk.classList.remove('on'), 4000);
    Loop.add(function hold(dt) {
      if (!holding) { p = Math.max(0, p - dt * 3); draw(); return p > 0 ? undefined : false; }
      p = Math.min(1, (performance.now() - start) / HOLD); draw();
      if (p >= 1) { holding = false; exitBtn.classList.remove('holding'); p = 0; draw(); goHome(); return false; }
    });
  };
  // Pointer + touch both start it (whichever iPadOS delivers first). Cancels are ignored on purpose:
  // iPadOS may cancel a long press near the screen edge even though the finger is still down.
  exitBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); begin(); });
  exitBtn.addEventListener('touchstart', (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); begin(); }, { passive: false });
  exitBtn.addEventListener('pointerup', finish);
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') finish(); });
  window.addEventListener('touchend', (e) => { if (![...e.touches].some((t) => exitBtn.contains(t.target))) finish(); }, true);
  window.addEventListener('touchcancel', (e) => { if (!e.touches.length) finish(); }, true);
  const ok = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (exitOk.classList.contains('on')) goHome(); };
  exitOk.addEventListener('pointerdown', ok);
  exitOk.addEventListener('touchstart', ok, { passive: false });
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
