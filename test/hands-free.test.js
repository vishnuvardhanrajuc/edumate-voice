import assert from 'node:assert/strict';
import test from 'node:test';
import { createHandsFree } from '../public/js/hands-free.js';

test('a playback handoff schedules one capture and respects pause, stop and the interlock', () => {
  const scheduled = new Map();
  const clock = {
    setTimeout: (fn) => { const id = Symbol(); scheduled.set(id, fn); return id; },
    clearTimeout: (id) => scheduled.delete(id),
  };
  const run = () => {
    for (const [id, fn] of [...scheduled]) {
      scheduled.delete(id);
      fn();
    }
  };
  let allowed = false;
  let captures = 0;
  const states = [];
  const handsFree = createHandsFree({
    canListen: () => allowed, listen: () => captures++, onChange: (state) => states.push(state),
  }, clock);

  handsFree.queue();
  assert.equal(scheduled.size, 0);
  handsFree.start();
  handsFree.queue();
  assert.equal(scheduled.size, 1);
  run();
  assert.equal(captures, 0);
  assert.equal(scheduled.size, 0);

  allowed = true;
  handsFree.queue();
  run();
  assert.equal(captures, 1);
  assert.equal(scheduled.size, 0);
  handsFree.queue();
  handsFree.pause();
  run();
  handsFree.start();
  handsFree.stop();
  run();
  assert.equal(captures, 1);
  assert.deepEqual(states, ['active', 'paused', 'active', 'off']);
});

test('silence retry is bounded and reviewing a draft resumes without overriding navigation', () => {
  const clock = { setTimeout: () => 1, clearTimeout() {} };
  const free = createHandsFree({ canListen: () => true, listen() {}, onChange() {} }, clock);
  free.start();
  assert.equal(free.retrySilence(), true);
  assert.equal(free.retrySilence(), false);
  free.noteSpeech();
  assert.equal(free.retrySilence(), true);
  free.pause('review');
  assert.equal(free.reason, 'review');
  free.resumeAfterReview();
  assert.equal(free.state, 'active');
  free.pause('review');
  free.pause('navigation');
  free.resumeAfterReview();
  assert.equal(free.reason, 'navigation');
  assert.equal(free.state, 'paused');
});
