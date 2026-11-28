import assert from 'node:assert/strict';
import test from 'node:test';
import { visualLessons, visualState } from '../public/js/visuals.js';

test('visuals are limited to six supported lessons with a text alternative', () => {
  assert.equal(Object.keys(visualLessons).length, 6);
  assert.equal(visualState('heredity'), null);
  for (const id of Object.keys(visualLessons)) {
    assert.ok(visualState(id).summary);
    assert.ok(visualState(id).detail);
  }
});

test('equal and opposite forces act on distinct objects in both lesson scenes', () => {
  const skaters = visualState('newtons-third-law', { force: 8 }, 'test');
  assert.equal(skaters.forceOnLeft, -8);
  assert.equal(skaters.forceOnRight, 8);
  assert.match(skaters.detail, /skater/u);
  const wall = visualState('newtons-third-law', { force: 99 }, 'adapt');
  assert.equal(wall.forceOnLeft, -12);
  assert.equal(wall.forceOnRight, 12);
  assert.match(wall.detail, /wall/u);
});

test('force, mass and circuit controls use the expected physical relationships', () => {
  assert.equal(visualState('newtons-second-law', { force: 12, mass: 4 }).acceleration, 3);
  assert.equal(visualState('newtons-second-law', { force: 12, mass: 8 }).acceleration, 1.5);
  assert.equal(visualState('ohms-law', { voltage: 9, resistance: 3 }).current, 3);
  assert.equal(visualState('ohms-law', { voltage: 0, resistance: 3 }).current, 0);
});

test('triangles, pH and photosynthesis update from changing inputs', () => {
  assert.equal(visualState('pythagorean-theorem', { a: 5, b: 12 }).hypotenuse, 13);
  for (const [ph, category] of [[0, 'acidic'], [7, 'neutral'], [14, 'basic']]) {
    assert.equal(visualState('acids-bases-ph', { ph }).category, category);
  }
  assert.equal(visualState('photosynthesis').active, true);
  assert.equal(visualState('photosynthesis', { light: false }).active, false);
  assert.equal(visualState('photosynthesis', { water: false }).active, false);
});
