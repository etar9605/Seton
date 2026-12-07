import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleLine, insertAt, resizeRect, fitImage, parseJSON, clamp } from '../web/logic.js';

test('toggleLine flips only the chosen line, both ways', () => {
  assert.equal(toggleLine('a\n☐ b\n☐ c', 1), 'a\n☑ b\n☐ c');
  assert.equal(toggleLine('☑ x', 0), '☐ x');
  assert.equal(toggleLine('plain', 0), 'plain');
  assert.equal(toggleLine('a', 5), 'a');
});

test('insertAt replaces the selection and moves the caret', () => {
  assert.deepEqual(insertAt('abcdef', 2, 4, '☐ '), { text: 'ab☐ ef', caret: 4 });
});

test('resizeRect keeps the opposite edge fixed and respects the minimum', () => {
  const r = { x: 100, y: 100, w: 300, h: 300 };
  assert.deepEqual(resizeRect('right', r, 50, 0, 260), { x: 100, y: 100, w: 350, h: 300 });
  assert.deepEqual(resizeRect('left', r, 50, 0, 260), { x: 140, y: 100, w: 260, h: 300 });
  assert.deepEqual(resizeRect('top_left', r, -20, -30, 260), { x: 80, y: 70, w: 320, h: 330 });
  assert.deepEqual(resizeRect('bottom', r, 0, -200, 260), { x: 100, y: 100, w: 300, h: 260 });
});

test('fitImage never enlarges', () => {
  assert.deepEqual(fitImage(100, 50, 400, 400), { width: 100, height: 50 });
  assert.deepEqual(fitImage(800, 400, 400, 400), { width: 400, height: 200 });
});

test('parseJSON / clamp', () => {
  assert.deepEqual(parseJSON('{bad', []), []);
  assert.deepEqual(parseJSON(null, 1), 1);
  assert.equal(clamp(5, 0, 3), 3);
});
