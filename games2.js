/* Zoey's Games — sea, shapes, fireworks, feed, puzzle, balloons. */
'use strict';

/* ═══════════════════ 7. Under the sea — new friends swim in as you play ═══════════════════ */
const SEA_FRIENDS = [
  ['🐠', 'Fish'], ['🐢', 'Turtle'], ['🐟', 'Fish'], ['🐡', 'Puffer fish'],
  ['🐙', 'Octopus'], ['🐬', 'Dolphin'], ['🐳', 'Whale'], ['🦭', 'Seal'],
  ['🐢', 'Turtle'], ['🦈', 'Shark'], ['🐠', 'Fish'], ['🦑', 'Squid'],
];

/* ═══════════════════ 8. Shape friends — cute shapes, 2 → 6 per level ═══════════════════ */
function starPath(cx = 50, cy = 52, ro = 47, ri = 20) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); }
  return d + 'Z';
}
function polyPath(n, r = 45, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }
  return d + 'Z';
}
const SHAPE_POOL = [
  { id: 'circle', name: 'Circle', cname: 'Red', col: '#ff5d73', svg: '<circle cx="50" cy="50" r="44"/>' },
  { id: 'square', name: 'Square', cname: 'Blue', col: '#4d96ff', svg: '<rect x="8" y="8" width="84" height="84" rx="14"/>' },
  { id: 'tri', name: 'Triangle', cname: 'Green', col: '#3cc56b', svg: '<path d="M50 8 L94 88 L6 88 Z" stroke-linejoin="round" stroke-width="10"/>' },
  { id: 'star', name: 'Star', cname: 'Yellow', col: '#ffc53d', svg: `<path d="${starPath()}" stroke-linejoin="round" stroke-width="8"/>` },
  { id: 'heart', name: 'Heart', cname: 'Pink', col: '#ff6fb5', svg: '<path d="M50 90 C14 66 4 46 4 30 C4 14 17 5 30 5 C40 5 47 11 50 19 C53 11 60 5 70 5 C83 5 96 14 96 30 C96 46 86 66 50 90 Z"/>' },
  { id: 'diamond', name: 'Diamond', cname: 'Purple', col: '#9b5de5', svg: '<path d="M50 4 L92 50 L50 96 L8 50 Z" stroke-linejoin="round" stroke-width="8"/>' },
  { id: 'hex', name: 'Hexagon', cname: 'Orange', col: '#ff9a2e', svg: `<path d="${polyPath(6, 46, 0)}" stroke-linejoin="round" stroke-width="8"/>` },
  { id: 'moon', name: 'Moon', cname: 'Teal', col: '#16c2c2', svg: '<path d="M62 6 A44 44 0 1 0 94 70 A36 36 0 1 1 62 6 Z"/>' },
];
const SHAPE_LEVELS = [['circle', 'square'], ['circle', 'square', 'tri'], ['circle', 'square', 'tri', 'star'], ['circle', 'square', 'tri', 'star', 'heart'], ['circle', 'tri', 'star', 'heart', 'diamond', 'square']];
const FACE = `<g class="face"><g class="eyes"><ellipse cx="38" cy="46" rx="6" ry="7.5" fill="#2b1d33"/><ellipse cx="62" cy="46" rx="6" ry="7.5" fill="#2b1d33"/><circle cx="40" cy="43.5" r="2.2" fill="#fff"/><circle cx="64" cy="43.5" r="2.2" fill="#fff"/></g>
  <path d="M42 58 Q50 66 58 58" stroke="#2b1d33" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="58" r="5" fill="#fff" opacity="0.35"/><circle cx="70" cy="58" r="5" fill="#fff" opacity="0.35"/></g>`;


/* ═══════════════════ 10. Feed the animals — any food at first, then their favourite ═══════════════════ */
const EATERS = [
  { ch: '🐰', v: 'bunny', name: 'Bunny', fav: '🥕', food: 'carrot' },
  { ch: '🐵', v: 'monkey', name: 'Monkey', fav: '🍌', food: 'banana' },
  { ch: '🐭', v: 'mouse', name: 'Mouse', fav: '🧀', food: 'cheese' },
  { ch: '🐶', v: 'dog', name: 'Doggy', fav: '🦴', food: 'bone' },
  { ch: '🐻', v: 'bear', name: 'Bear', fav: '🍯', food: 'honey' },
  { ch: '🐱', v: 'cat', name: 'Kitty', fav: '🐟', food: 'fish' },
  { ch: '🐼', v: 'bear', name: 'Panda', fav: '🎋', food: 'bamboo' },
  { ch: '🐦', v: 'bird', name: 'Birdie', fav: '🍓', food: 'strawberry' },
];
const FOODS = ['🍎', '🍌', '🥕', '🍓', '🧀', '🍉', '🍪', '🍇', '🥦', '🍯', '🐟', '🦴', '🎋', '🍐'];

/* ═══════════════════ 11. Picture puzzle — 2, 3, 4, then 6 pieces ═══════════════════ */
const PUZZLES = [
  { ch: '🐶', v: 'dog', name: 'Doggy', bg: ['#ff9f43', '#ff5d73'] }, { ch: '🐱', v: 'cat', name: 'Kitty', bg: ['#9b5de5', '#f15bb5'] },
  { ch: '🐮', v: 'cow', name: 'Cow', bg: ['#3cc56b', '#00b4d8'] }, { ch: '🦁', v: 'lion', name: 'Lion', bg: ['#ffbe0b', '#fb5607'] },
  { ch: '🐸', v: 'frog', name: 'Frog', bg: ['#06d6a0', '#118ab2'] }, { ch: '🐷', v: 'pig', name: 'Pig', bg: ['#ff6fb5', '#ff4d5e'] },
  { ch: '🐘', v: 'elephant', name: 'Elephant', bg: ['#3d8bff', '#9b5de5'] }, { ch: '🐰', v: 'bunny', name: 'Bunny', bg: ['#ff9a8b', '#ff6a88'] },
  { ch: '🐵', v: 'monkey', name: 'Monkey', bg: ['#ffd23f', '#ff9a2e'] }, { ch: '🦆', v: 'duck', name: 'Duck', bg: ['#00c2d1', '#3cc56b'] },
];
const PUZZLE_GRIDS = [[2, 1], [3, 1], [2, 2], [3, 2]];

/* ═══════════════════ 12. Colour balloons — name the colours, then find one colour ═══════════════════ */
const BALLOON_COLS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
