/* Zoey's Games — animals, bubbles, paint, peekaboo, keys, xylophone. */
'use strict';

/* ═══════════════════ 1. Animal friends (3 worlds, tap them all to move on) ═══════════════════ */
const ANIMAL_SETS = [
  { scene: 'meadow', list: [['🐮', 'cow', 'Cow'], ['🐷', 'pig', 'Pig'], ['🐑', 'sheep', 'Sheep'], ['🦆', 'duck', 'Duck'], ['🐴', 'horse', 'Horse'], ['🐓', 'rooster', 'Rooster'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty']] },
  { scene: 'jungle', list: [['🦁', 'lion', 'Lion'], ['🐘', 'elephant', 'Elephant'], ['🐵', 'monkey', 'Monkey'], ['🐯', 'tiger', 'Tiger'], ['🐻', 'bear', 'Bear'], ['🐸', 'frog', 'Frog'], ['🦉', 'owl', 'Owl'], ['🦓', 'zebra', 'Zebra']] },
  { scene: 'garden', list: [['🐰', 'bunny', 'Bunny'], ['🐭', 'mouse', 'Mouse'], ['🐦', 'bird', 'Birdie'], ['🐥', 'chick', 'Chick'], ['🦜', 'parrot', 'Parrot'], ['🐝', 'bee', 'Bee'], ['🦃', 'turkey', 'Turkey'], ['🐐', 'goat', 'Goat']] },
];

/* ═══════════════════ 2. Bubble pop — count to ten, then faster ═══════════════════ */
const BUBBLE_SKINS = [null, ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐥', '🐵'], ['🍓', '🍎', '🍌', '🍊', '🍇', '🍉', '🍒'], ['⭐', '🌟', '💖', '🌈', '🦋', '🌸']];

/* ═══════════════════ 3. Paint studio: colours, stamps, colouring pages ═══════════════════ */
const PAGES = [null, 'heart', 'star', 'sun', 'fish', 'house', 'flower'];
function drawPage(c, kind, w, h) {
  c.clearRect(0, 0, w, h);
  if (!kind) return;
  const s = Math.min(w, h) * 0.34, cx = w / 2, cy = h * 0.47;
  c.save(); c.translate(cx, cy); c.lineWidth = 12; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = 'rgba(59,47,74,0.85)';
  c.beginPath();
  if (kind === 'heart') { c.moveTo(0, s * 0.9); c.bezierCurveTo(-s * 1.4, 0, -s * 0.8, -s * 1.1, 0, -s * 0.45); c.bezierCurveTo(s * 0.8, -s * 1.1, s * 1.4, 0, 0, s * 0.9); }
  if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }
  if (kind === 'sun') { c.arc(0, 0, s * 0.55, 0, 6.283); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.moveTo(Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72); c.lineTo(Math.cos(a) * s, Math.sin(a) * s); } c.moveTo(-s * 0.2, -s * 0.1); c.arc(-s * 0.2, -s * 0.1, 3, 0, 6.283); c.moveTo(s * 0.2, -s * 0.1); c.arc(s * 0.2, -s * 0.1, 3, 0, 6.283); c.moveTo(-s * 0.25, s * 0.15); c.quadraticCurveTo(0, s * 0.35, s * 0.25, s * 0.15); }
  if (kind === 'fish') { c.ellipse(-s * 0.15, 0, s * 0.75, s * 0.45, 0, 0, 6.283); c.moveTo(s * 0.55, 0); c.lineTo(s, -s * 0.4); c.lineTo(s, s * 0.4); c.closePath(); c.moveTo(-s * 0.5, -s * 0.1); c.arc(-s * 0.55, -s * 0.1, 6, 0, 6.283); }
  if (kind === 'house') { c.rect(-s * 0.7, -s * 0.1, s * 1.4, s); c.moveTo(-s * 0.9, -s * 0.05); c.lineTo(0, -s * 0.85); c.lineTo(s * 0.9, -s * 0.05); c.rect(-s * 0.18, s * 0.4, s * 0.36, s * 0.5); c.rect(-s * 0.55, s * 0.1, s * 0.28, s * 0.25); c.rect(s * 0.27, s * 0.1, s * 0.28, s * 0.25); }
  if (kind === 'flower') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * s * 0.75 + s * 0.3, Math.sin(a) * s * 0.75 - s * 0.2); c.arc(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45 - s * 0.2, s * 0.3, 0, 6.283); } c.moveTo(s * 0.25, -s * 0.2); c.arc(0, -s * 0.2, s * 0.25, 0, 6.283); c.moveTo(0, s * 0.05); c.lineTo(0, s); }
  c.stroke(); c.restore();
}

/* ═══════════════════ 4. Peekaboo — find every friend, then more hiding spots ═══════════════════ */
const HIDERS = [
  ['🐮', 'cow', 'Cow'], ['🐶', 'dog', 'Doggy'], ['🐱', 'cat', 'Kitty'], ['🦆', 'duck', 'Duck'], ['🐑', 'sheep', 'Sheep'], ['🐷', 'pig', 'Pig'], ['🐥', 'chick', 'Chick'],
  ['🐸', 'frog', 'Frog'], ['🐻', 'bear', 'Bear'], ['🐵', 'monkey', 'Monkey'], ['🐘', 'elephant', 'Elephant'], ['🐰', 'bunny', 'Bunny'], ['🐼', 'bear', 'Panda'],
  ['🦁', 'lion', 'Lion'], ['🐯', 'tiger', 'Tiger'], ['🦉', 'owl', 'Owl'], ['🐭', 'mouse', 'Mouse'], ['🐴', 'horse', 'Horse'], ['🦒', 'bunny', 'Giraffe'], ['🐧', 'chick', 'Penguin'],
];
const COVERS = [
  { ch: '🌳', bg: 'linear-gradient(180deg,#cdeeff 60%,#9fdc7c 60%)', move: { x: 0.62, y: 0.05, r: 14 } },
  { ch: '☁️', bg: 'linear-gradient(180deg,#a8dcff,#dff2ff)', move: { x: 0, y: -0.68, r: 0 } },
  { ch: '🚪', bg: 'linear-gradient(180deg,#ffd9b0,#ffc790)', move: { x: -0.62, y: 0, r: -6 } },
  { ch: '🎁', bg: 'linear-gradient(180deg,#ffe0f0,#ffc4e1)', move: { x: 0, y: -0.7, r: 24 } },
  { ch: '🌷', bg: 'linear-gradient(180deg,#fff4c4 60%,#b7e48c 60%)', move: { x: 0, y: 0.68, r: 0 } },
  { ch: '⛺', bg: 'linear-gradient(180deg,#d9f0ff 62%,#bfe39a 62%)', move: { x: 0.62, y: 0, r: 8 } },
  { ch: '🏠', bg: 'linear-gradient(180deg,#e3f4ff 62%,#a9dc85 62%)', move: { x: -0.62, y: 0, r: -8 } },
  { ch: '🌵', bg: 'linear-gradient(180deg,#ffe9c2 62%,#f2cf8a 62%)', move: { x: 0.62, y: 0, r: 12 } },
  { ch: '🧺', bg: 'linear-gradient(180deg,#fff0d9,#ffd9a8)', move: { x: 0, y: 0.7, r: 0 } },
  { ch: '🍄', bg: 'linear-gradient(180deg,#e8ffe0 62%,#9fd77f 62%)', move: { x: -0.62, y: 0.05, r: -14 } },
  { ch: '🏰', bg: 'linear-gradient(180deg,#e6e0ff 62%,#b6e39a 62%)', move: { x: 0, y: -0.7, r: 0 } },
  { ch: '☂️', bg: 'linear-gradient(180deg,#d6efff,#bfe3ff)', move: { x: 0, y: -0.7, r: 30 } },
];
const PEEK_COUNTS = [4, 6, 6, 9];

/* ═══════════════════ 5. Smash keys — mash away; catch the sparkle key to level up ═══════════════════ */
const KEY_THEMES = [
  ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5', '#f15bb5', '#00c2d1'],
  ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
  ['#03045e', '#0077b6', '#00b4d8', '#48cae4', '#90e0ef', '#0096c7', '#023e8a', '#ade8f4'],
  ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff', '#06d6a0', '#ef476f', '#ffd166'],
];
const KEY_POPS = ['🐶', '🐱', '🦆', '🐸', '🚗', '🍎', '🐠', '🦋', '🐰', '🚂', '🍓', '🐥', '🌈', '🐵', '⚽', '🌸', '🐢', '🎈', '🦁', '🍌', '🐷', '🚀', '🐮', '🐳'];
const KEY_BG = ['#2c2541', '#3a2f5c', '#06213a', '#1b1030'];

/* ═══════════════════ 6. Rainbow xylophone — follow the light to play real songs ═══════════════════ */
// Bars: 0=C 1=D 2=E 3=F 4=G 5=A 6=B 7=C'
const SONGS = [
  { name: 'Twinkle Twinkle Little Star', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { name: 'Mary had a little lamb', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] },
  { name: 'Old MacDonald', notes: [4, 4, 4, 1, 2, 2, 1, 6, 6, 5, 5, 4] },
  { name: 'Row row row your boat', notes: [0, 0, 0, 1, 2, 2, 1, 2, 3, 4] },
  { name: 'The wheels on the bus', notes: [0, 3, 3, 3, 3, 5, 7, 5, 3] },
];
