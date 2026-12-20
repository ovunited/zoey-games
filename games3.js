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


/* ═══════════════════ 14. 123 ═══════════════════ */
const COUNT_THINGS = [['🦆', 'duck'], ['🐶', 'dog'], ['🐱', 'cat'], ['🐷', 'pig'], ['🐮', 'cow'], ['🐸', 'frog'], ['🐥', 'chick'], ['🐑', 'sheep'], ['🐴', 'horse'], ['🐝', 'bee']];
