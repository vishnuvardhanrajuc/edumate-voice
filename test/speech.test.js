import assert from 'node:assert/strict';
import test from 'node:test';
import { createRecognition, createSpeaker, recognitionMessage } from '../public/js/speech.js';

function mockClock() {
  let now = 0;
  let id = 0;
  const timers = new Map();
  return {
    setTimeout(run, delay) {
      timers.set(++id, { run, at: now + delay });
      return id;
    },
    clearTimeout(timer) { timers.delete(timer); },
    advance(duration) {
      const target = now + duration;
      for (;;) {
        const next = [...timers].sort(([, a], [, b]) => a.at - b.at)[0];
        if (!next || next[1].at > target) break;
        const [timer, { run, at }] = next;
        now = at;
        timers.delete(timer);
        run();
      }
      now = target;
    },
  };
}

function mockRecognition({ starts = true } = {}) {
  let current;
  const clock = mockClock();
  const events = [];
  const outcomes = [];
  class Recognition {
    stops = 0;
    aborts = 0;
    constructor() { current = this; }
    start() { if (starts) this.onstart(); }
    stop() { this.stops++; }
    abort() { this.aborts++; this.onend(); }
  }
  const adapter = createRecognition({ webkitSpeechRecognition: Recognition }, clock);
  return {
    adapter, clock, events, outcomes,
    get current() { return current; },
    start() {
      adapter.start('hi-IN', {
        onListen: () => events.push('listening'),
        onPreview: (result) => events.push(result),
        onProcessing: () => events.push('processing'),
        onFinish: (result) => outcomes.push(result),
      });
      return current;
    },
  };
}

const utterance = (transcript, isFinal = false) => Object.assign([{ transcript }], { isFinal });

test('joins all final segments, replaces interim segments, and waits for end before review', () => {
  const mock = mockRecognition();
  assert.equal(mock.adapter.available, true);
  const attempt = mock.start();
  assert.equal(attempt.lang, 'hi-IN');
  assert.equal(attempt.continuous, true);
  assert.equal(attempt.interimResults, true);
  const first = utterance('न्यूटन की', true);
  attempt.onresult({ results: [first, utterance('तीसरा')] });
  assert.deepEqual(mock.events.at(-1), { finalText: 'न्यूटन की', interimText: 'तीसरा' });
  attempt.onresult({ resultIndex: 1, results: [first, utterance('तीसरी')] });
  assert.deepEqual(mock.events.at(-1), { finalText: 'न्यूटन की', interimText: 'तीसरी' });
  mock.adapter.stop();
  mock.adapter.stop();
  assert.equal(attempt.stops, 1);
  assert.equal(mock.events.at(-1), 'processing');
  assert.deepEqual(mock.outcomes, []);
  attempt.onresult({ resultIndex: 1, results: [first, utterance('तीसरी', true)] });
  attempt.onend();
  attempt.onend();
  assert.deepEqual(mock.outcomes, [{ text: 'न्यूटन की तीसरी', provisional: false }]);
});

test('allows a natural pause and does not close while the browser detects speech', () => {
  const mock = mockRecognition();
  const attempt = mock.start();
  mock.clock.advance(1200);
  attempt.onspeechstart();
  attempt.onresult({ results: [utterance('न्यूटन की', true)] });
  mock.clock.advance(5000);
  assert.equal(attempt.stops, 0);
  attempt.onspeechend();
  mock.clock.advance(2000);
  assert.equal(attempt.stops, 0);
  attempt.onspeechstart();
  mock.clock.advance(1500);
  assert.equal(attempt.stops, 0);
  attempt.onspeechend();
  mock.clock.advance(2500);
  assert.equal(attempt.stops, 1);
  attempt.onend();
  assert.deepEqual(mock.outcomes, [{ text: 'न्यूटन की', provisional: false }]);
});

test('recovers interim-only and mixed results on early end, and removes retracted hypotheses', () => {
  const mock = mockRecognition();
  const partial = mock.start();
  partial.onresult({ results: [utterance('Newton ka teesra')] });
  partial.onend();
  const mixed = mock.start();
  const final = utterance('Newton ka', true);
  mixed.onresult({ results: [final, utterance('teesra')] });
  mixed.onend();
  const retracted = mock.start();
  retracted.onresult({ results: [final, utterance('teesra')] });
  retracted.onresult({ resultIndex: 1, results: [final] });
  retracted.onend();
  assert.deepEqual(mock.outcomes, [
    { text: 'Newton ka teesra', provisional: true },
    { text: 'Newton ka teesra', provisional: true },
    { text: 'Newton ka', provisional: false },
  ]);
});

test('handles silence and caps a session even when browser events are missing', () => {
  const silent = mockRecognition();
  const attempt = silent.start();
  silent.clock.advance(10000);
  assert.equal(attempt.stops, 1);
  attempt.onend();
  assert.deepEqual(silent.outcomes, [{ error: 'no-speech' }]);

  const stuck = mockRecognition({ starts: false });
  const pending = stuck.start();
  stuck.clock.advance(15000);
  assert.equal(pending.aborts, 1);
  assert.deepEqual(stuck.outcomes, [{ error: 'timeout' }]);

  const long = mockRecognition();
  const recording = long.start();
  recording.onspeechstart();
  recording.onresult({ results: [utterance('Newton')] });
  long.clock.advance(35000);
  assert.equal(recording.stops, 1);
  assert.deepEqual(long.outcomes, []);
  long.clock.advance(2500);
  assert.equal(recording.aborts, 1);
  assert.deepEqual(long.outcomes, [{ text: 'Newton', provisional: true }]);
});

test('flags a low-confidence browser final for confirmation', () => {
  const mock = mockRecognition();
  const attempt = mock.start();
  const result = utterance('Newton third law', true);
  result[0].confidence = 0.3;
  attempt.onresult({ results: [result] });
  attempt.onend();
  assert.deepEqual(mock.outcomes, [{ text: 'Newton third law', provisional: true }]);
});

test('reports microphone errors and ignores cancelled listening sessions', () => {
  const mock = mockRecognition();
  const blocked = mock.start();
  blocked.onerror({ error: 'not-allowed' });
  assert.deepEqual(mock.outcomes, []);
  blocked.onend();
  const cancelled = mock.start();
  mock.adapter.cancel();
  const next = mock.start();
  cancelled.onresult({ results: [utterance('stale', true)] });
  cancelled.onend();
  next.onnomatch();
  next.onend();
  mock.clock.advance(40000);
  assert.deepEqual(mock.outcomes, [{ error: 'not-allowed' }, { error: 'no-match' }]);
  assert.match(recognitionMessage('not-allowed'), /permission was denied/);
  assert.equal(createRecognition({}).available, false);
});

test('uses a Hindi voice when available and exposes a fallback otherwise', () => {
  const voices = [{ lang: 'en-IN' }];
  const synthesis = new EventTarget();
  let pending;
  let cancelled = 0;
  synthesis.getVoices = () => voices;
  synthesis.speak = (utterance) => { pending = utterance; };
  synthesis.cancel = () => { cancelled++; };
  const speaker = createSpeaker({
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  }, mockClock());
  let voicesChanged = false;
  speaker.onVoicesChange(() => { voicesChanged = true; });
  assert.equal(speaker.availability('hi-IN'), 'missing-hindi');
  const callbacks = { onStart() {}, onFinish: () => assert.fail('Unexpected playback callback') };
  assert.equal(speaker.speak('नमस्ते', 'hi-IN', callbacks), false);

  voices.push({ lang: 'hi-IN' });
  synthesis.dispatchEvent(new Event('voiceschanged'));
  assert.equal(voicesChanged, true);
  assert.equal(speaker.speak('नमस्ते', 'hi-IN', callbacks), true);
  assert.equal(pending.text, 'नमस्ते');
  assert.equal(pending.voice.lang, 'hi-IN');
  speaker.stop();
  pending.onend();
  assert.equal(cancelled, 1);
  assert.equal(createSpeaker({}).availability('en-IN'), 'unavailable');
});

test('reports actual playback start and end and recovers when playback never starts', () => {
  const clock = mockClock();
  const events = [];
  let pending;
  const speaker = createSpeaker({
    speechSynthesis: {
      getVoices: () => [],
      speak: (message) => { pending = message; },
      cancel: () => events.push('cancel'),
    },
    SpeechSynthesisUtterance: class {},
  }, clock);
  const callbacks = { onStart: () => events.push('start'), onFinish: (error) => events.push(error || 'end') };
  speaker.speak('Explain the rule.', 'en-IN', callbacks);
  assert.deepEqual(events, []);
  pending.onstart();
  pending.onend();
  clock.advance(10000);
  assert.deepEqual(events, ['start', 'end']);

  speaker.speak('This never starts.', 'en-IN', callbacks);
  clock.advance(8000);
  assert.equal(events.at(-2), 'cancel');
  assert.match(events.at(-1), /Speech playback failed/);
});

test('playback speed and pause suspend the watchdog until audio resumes or stops', () => {
  const clock = mockClock();
  const events = [];
  let pending;
  const speaker = createSpeaker({
    speechSynthesis: {
      getVoices: () => [],
      speak(message) { pending = message; },
      cancel() { events.push('cancel'); },
      pause() { events.push('pause'); },
      resume() { events.push('resume'); },
    },
    SpeechSynthesisUtterance: class {},
  }, clock);
  speaker.speak('Pause and resume this explanation.', 'en-IN', {
    rate: 1.05, onStart: () => events.push('start'), onFinish: () => events.push('finish'),
  });
  assert.equal(pending.rate, 1.05);
  pending.onstart();
  speaker.togglePause();
  assert.equal(speaker.paused, true);
  clock.advance(60000);
  assert.deepEqual(events, ['start', 'pause']);
  speaker.togglePause();
  assert.equal(speaker.paused, false);
  speaker.togglePause();
  speaker.stop();
  clock.advance(60000);
  assert.deepEqual(events, ['start', 'pause', 'resume', 'pause', 'cancel', 'resume']);
});
