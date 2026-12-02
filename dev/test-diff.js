/* Unit checks for the move detector. Usage: node dev/test-diff.js */
require('../src/core/watcher.js');
const assert = require('assert');
const { diffPositions } = globalThis.SkinChess;
const pos = (o) => new Map(Object.entries(o));

const cases = [
  ['quiet move', { 52: 'wp', 58: 'bk' }, { 54: 'wp', 58: 'bk' }, { piece: 'wp', from: '52', to: '54', captured: null }],
  ['capture', { 54: 'wp', 45: 'bp' }, { 45: 'wp' }, { piece: 'wp', from: '54', to: '45', captured: 'bp', capturedAt: '45' }],
  ['castle', { 51: 'wk', 81: 'wr' }, { 71: 'wk', 61: 'wr' }, { piece: 'wk', from: '51', to: '71', castle: true }],
  ['en passant', { 55: 'wp', 45: 'bp' }, { 46: 'wp' }, { piece: 'wp', from: '55', to: '46', captured: 'bp', capturedAt: '45' }],
  ['promotion capture', { 27: 'wp', 18: 'br' }, { 18: 'wq' }, { piece: 'wq', from: '27', to: '18', captured: 'br' }],
  ['takeback', { 45: 'wp' }, { 54: 'wp', 45: 'bp' }, { piece: 'wp', to: '54', undo: true }],
];
for (const [name, a, b, expect] of cases) {
  const ev = diffPositions(pos(a), pos(b));
  for (const [k, v] of Object.entries(expect)) assert.strictEqual(ev[k], v, `${name}: ${k} = ${ev[k]}, expected ${v}`);
  console.log('ok -', name);
}
assert.strictEqual(diffPositions(pos({ 11: 'wr' }), pos({ 11: 'wr' })), null);
const full = {}; for (let f = 1; f <= 8; f++) { full[`${f}2`] = 'wp'; full[`${f}7`] = 'bp'; }
assert.strictEqual(diffPositions(pos({}), pos(full)), null, 'new game is not a move');
console.log('ok - no-ops ignored');
