import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { lesson } from '../public/js/lesson.js';
import { learningStorageKey } from '../public/js/progress.js';

function createTutorFixture() {
  const selectors = new Map();
  const languages = [];
  const loop = [];
  const synth = new EventTarget();
  const spoken = [];
  let capture;
  let activeElement;

  class Element extends EventTarget {
    attributes = new Map();
    children = [];
    dataset = {};
    value = '';
    disabled = false;
    isConnected = false;
    maxLength = 300;

    append(...children) {
      for (const child of children) {
        child.parent = this;
        child.isConnected = true;
        this.children.push(child);
      }
    }
    replaceWith(replacement) {
      replacement.parent = this.parent;
      replacement.isConnected = true;
      this.parent.children[this.parent.children.indexOf(this)] = replacement;
      this.isConnected = false;
    }
    replaceChildren() {
      for (const child of this.children) child.isConnected = false;
      this.children = [];
    }
    setAttribute(name, value) { this.attributes.set(name, value); }
    removeAttribute(name) { this.attributes.delete(name); }
    toggleAttribute(name, present) {
      if (present) this.setAttribute(name, '');
      else this.removeAttribute(name);
    }
    focus() { activeElement = this; }
    showModal() { this.open = true; this.focus(); }
    close() { this.open = false; this.dispatchEvent(new Event('close')); }
    click() {
      if (this.disabled) return;
      this.focus();
      this.dispatchEvent(new Event('click'));
    }
    querySelectorAll() {
      return this.children.flatMap((child) => child.dataset.voiceLang ? [child] : child.querySelectorAll());
    }
  }

  function element(selector) {
    if (!selectors.has(selector)) selectors.set(selector, new Element());
    return selectors.get(selector);
  }

  for (const language of [...Object.keys(lesson.languages), 'auto']) {
    const button = new Element();
    button.dataset.language = language;
    languages.push(button);
  }
  for (let index = 0; index < 9; index++) loop.push(new Element());

  class Recognition {
    constructor() { capture = this; }
    start() { this.onstart(); }
    stop() {}
    abort() { this.onend(); }
    result(transcript, isFinal) {
      this.onresult({ results: [Object.assign([{ transcript }], { isFinal })] });
    }
  }

  synth.getVoices = () => [{ lang: 'hi-IN' }, { lang: 'en-IN' }];
  synth.speak = (utterance) => { spoken.push(utterance); };
  synth.cancel = () => spoken.at(-1)?.onerror();
  const progress = new Map();
  const browser = {
    location: { hash: '#tutor' },
    history: { pushState(_state, _title, url) { browser.location.hash = url; } },
    SpeechRecognition: Recognition,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    speechSynthesis: synth,
    localStorage: { getItem: (key) => progress.get(key), setItem: (key, value) => progress.set(key, value), removeItem: (key) => progress.delete(key) },
  };
  const document = Object.assign(new EventTarget(), {
    body: new Element(),
    createElement: () => new Element(),
    querySelector: element,
    querySelectorAll: (selector) => selector === '#loop li' ? loop : selector === '[data-language]' ? languages : [],
  });
  Object.defineProperty(document, 'activeElement', { get: () => activeElement });
  activeElement = document.body;
  element('#reset-confirmation').hidden = true;

  return { document, browser, element, loop, spoken, progress, languages, get capture() { return capture; } };
}

test('understanding check controls reveal, pause and resume, then switch to clean topic context', async (t) => {
  const fixture = createTutorFixture();
  const { element, loop, progress } = fixture;
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js?check-controls');
  fixture.languages.find((button) => button.dataset.language === 'en').click();
  const submit = (value) => {
    element('#answer').value = value;
    element('#composer').dispatchEvent(new Event('submit', { cancelable: true }));
  };
  const action = (id) => element('#check-actions').children.find((button) => button.dataset.checkAction === id);
  assert.equal(element('#understanding-check').hidden, true);
  submit('Teach me linear equations');
  assert.equal(element('#understanding-check').hidden, false);
  assert.match(element('#check-question').textContent, /x plus 3/u);
  action('answer').click();
  assert.match(element('#check-question').textContent, /y plus 2/u);
  assert.equal(loop[4].dataset.stageState, 'completed');
  assert.equal(loop[5].dataset.stageState, 'active');
  assert.equal(element('#check-feedback').children[0].textContent, 'Answer shown');
  assert.equal(JSON.parse(progress.get(learningStorageKey)).completed.length, 0);
  action('skip').click();
  assert.equal(action('continue').hidden, false);
  assert.equal(loop[5].dataset.stageState, 'paused');
  action('continue').click();
  assert.equal(loop[5].dataset.stageState, 'active');
  submit('Newton third law');
  assert.equal(element('#check-feedback').children.length, 0);
  assert.equal(element('#transcript').children.length, 3);
  assert.match(element('#check-question').textContent, /skaters/u);
  assert.equal(loop[2].dataset.stageState, 'active');
});

test('visibility, navigation and Stop reject late recognition events and preserve the typed draft', async (t) => {
  const fixture = createTutorFixture();
  const { element, spoken } = fixture;
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js?capture-cancellation');
  const input = element('#answer');
  const mic = element('#microphone');
  const oldCaptureResult = () => {
    const oldCapture = fixture.capture;
    oldCapture.result('न्यूटन की तीसरी', false);
    return () => {
      const preserved = input.value;
      assert.match(preserved, /Saved draft.*न्यूटन की तीसरी/u);
      oldCapture.result('न्यूटन की तीसरी', true);
      oldCapture.onend();
      assert.equal(input.value, preserved);
      assert.equal(spoken.length, 0);
    };
  };
  input.value = 'Saved draft';
  mic.click();
  const hiddenResult = oldCaptureResult();
  fixture.document.hidden = true;
  fixture.document.dispatchEvent(new Event('visibilitychange'));
  hiddenResult();
  fixture.document.hidden = false;

  mic.click();
  const navigatedResult = oldCaptureResult();
  element('#brand-home').click();
  navigatedResult();
  element('#start-voice').click();
  const stoppedResult = oldCaptureResult();
  element('#hands-stop').dispatchEvent(new Event('click'));
  stoppedResult();
});

test('reviews partial Hindi recognition, speaks after Send and keeps playback and capture separate', async (t) => {
  const fixture = createTutorFixture();
  const { element, loop, spoken, progress } = fixture;
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js');

  const mic = element('#microphone');
  const input = element('#answer');
  const send = element('#send');
  const transcript = element('#transcript');
  const workspace = element('.workspace');
  const submit = () => element('#composer').dispatchEvent(new Event('submit', { cancelable: true }));

  mic.click();
  fixture.capture.result('न्यूटन की तीसरी', false);
  assert.equal(workspace.dataset.activity, 'listening');
  assert.equal(input.value, 'न्यूटन की तीसरी');
  assert.equal(send.disabled, true);
  mic.click();
  assert.equal(workspace.dataset.activity, 'processing');
  assert.equal(transcript.children.length, 1);
  assert.equal(spoken.length, 0);
  fixture.capture.onend();

  assert.equal(workspace.dataset.activity, 'provisional');
  assert.equal(input.readOnly, false);
  assert.equal(send.disabled, false);
  assert.equal(transcript.children.length, 1);
  input.value += '।';
  submit();
  const firstUserMessage = transcript.children[1];
  assert.equal(firstUserMessage.children[0].children[1].textContent, 'न्यूटन की तीसरी।');
  assert.equal(loop[2].attributes.get('aria-current'), 'step');
  assert.equal(workspace.dataset.activity, 'preparing');
  assert.equal(mic.disabled, true);
  const firstCapture = fixture.capture;
  mic.dispatchEvent(new Event('click'));
  assert.equal(fixture.capture, firstCapture);

  const copy = lesson.languages.hi;
  const explanation = spoken.at(-1);
  assert.ok(explanation.text.includes(copy.question));
  explanation.onstart();
  assert.equal(workspace.dataset.activity, 'speaking');
  assert.equal(mic.disabled, true);
  explanation.onend();
  assert.equal(workspace.dataset.activity, 'ready');
  assert.equal(mic.disabled, false);

  mic.click();
  const replay = transcript.children.at(-1).children.at(-1).children.at(-1);
  assert.equal(replay.disabled, true);
  replay.dispatchEvent(new Event('click'));
  assert.equal(spoken.length, 1);
  fixture.capture.result('ज़्यादा बल', true);
  fixture.capture.onend();
  submit();
  assert.ok(spoken.at(-1).text.includes(copy.reassess));
  spoken.at(-1).onend();

  input.value = 'बराबर और विपरीत';
  submit();
  const learning = JSON.parse(progress.get(learningStorageKey));
  assert.deepEqual(learning.completed, [lesson.id]);
  assert.deepEqual(learning.lessons[lesson.id].attempts.map(({ status, stage }) => [status, stage]), [
    ['incorrect', 'initial'], ['correct', 'reassessment'],
  ]);
  spoken.at(-1).onend();

  element('#restart').click();
  input.value = 'न्यूटन';
  submit();
  assert.equal(spoken.at(-1).text, copy.confirmTopic);
  spoken.at(-1).onend();
  assert.equal(workspace.dataset.activity, 'clarification');
  input.value = 'हाँ';
  submit();
  assert.equal(loop[2].attributes.get('aria-current'), 'step');
  spoken.at(-1).onend();
});

test('hands-free submits a final turn, waits for audio, and pauses on uncertain text', async (t) => {
  const fixture = createTutorFixture();
  const { element, spoken } = fixture;
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js?hands-free');
  const toggle = element('#hands-toggle');
  const status = element('#hands-status');
  toggle.click();
  await wait(450);
  const first = fixture.capture;
  assert.ok(first);
  first.result('न्यूटन की तीसरी', true);
  first.onend();
  assert.equal(spoken.length, 1);
  assert.equal(element('#microphone').disabled, true);
  spoken[0].onstart();
  assert.equal(fixture.capture, first);
  spoken[0].onend();
  await wait(450);
  assert.notEqual(fixture.capture, first);
  fixture.capture.result('बराबर', false);
  fixture.capture.onend();
  assert.equal(element('#answer').value, 'बराबर');
  assert.match(status.textContent, /रुका/);
  assert.equal(spoken.length, 1);

  element('#answer').value = 'बराबर';
  element('#composer').dispatchEvent(new Event('submit', { cancelable: true }));
  assert.equal(toggle.dataset.state, 'active');
  assert.equal(spoken.length, 2);
  spoken.at(-1).onend();
  await wait(450);
  const denied = fixture.capture;
  denied.onerror({ error: 'not-allowed' });
  denied.onend();
  assert.match(status.textContent, /रुका/);
  assert.match(element('#status').textContent, /अनुमति नहीं मिली/u);
  await wait(450);
  assert.equal(fixture.capture, denied);
  element('#hands-stop').click();
  assert.equal(element('#hands-stop').hidden, true);
});

test('library selection, mixed topic requests and a voice language change update the real controls', async (t) => {
  const fixture = createTutorFixture();
  const { element, spoken, languages, progress } = fixture;
  progress.set('edumate-voice.progress.v1', JSON.stringify([lesson.id]));
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js?topic-library');

  const input = element('#answer');
  const submit = (text) => {
    input.value = text;
    element('#composer').dispatchEvent(new Event('submit', { cancelable: true }));
  };
  assert.equal(element('#progress-count').textContent, '1 / 15');
  const groups = element('#topic-groups').children;
  assert.equal(groups.length, 4);
  groups[3].children.find(({ children }) => children[0]?.textContent === 'द्विघात समीकरण').click();
  assert.equal(element('#current-topic').textContent, 'द्विघात समीकरण');
  spoken.at(-1).onend();

  languages.find(({ dataset }) => dataset.language === 'auto').click();
  submit('Photosynthesis simple Hindi mein samjhao');
  assert.equal(element('#current-topic').textContent, 'प्रकाश संश्लेषण');
  assert.match(element('#transcript').children[0].children[1].children[1].textContent, /प्रकाश संश्लेषण/u);
  assert.match(spoken.at(-1).text, /कच्चे पदार्थ/u);
  spoken.at(-1).onend();
  submit('इंग्लिश में बोलो');
  assert.equal(element('#current-topic').textContent, 'Photosynthesis');
  spoken.at(-1).onend();
  submit('Give me a hint');
  spoken.at(-1).onend();
  const data = JSON.parse(progress.get(learningStorageKey));
  assert.equal(data.lessons.photosynthesis.hintsRequested, 1);
  assert.deepEqual(data.lessons.photosynthesis.attempts, []);
  assert.deepEqual(data.completed, [lesson.id]);
});

test('a clear but uncertain academic phrase is coached aloud and hands-free listens again', async (t) => {
  const fixture = createTutorFixture();
  const { element, spoken, languages } = fixture;
  globalThis.window = fixture.browser;
  globalThis.document = fixture.document;
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  await import('../public/js/app.js?hands-academic-recovery');
  languages.find(({ dataset }) => dataset.language === 'en').click();
  element('#hands-toggle').click();
  await wait(450);
  const first = fixture.capture;
  first.result('Explain Newton’s First Law', true);
  first.onend();
  first.onend();
  assert.equal(spoken.length, 1);
  spoken[0].onend();
  await wait(450);
  const second = fixture.capture;
  second.result('it could be zero', true);
  second.onend();
  assert.match(spoken[1].text, /keep the same velocity or stop/u);
  assert.equal(element('#hands-toggle').dataset.state, 'active');
  spoken[1].onend();
  await wait(450);
  const third = fixture.capture;
  assert.notEqual(third, second);
  element('#nav-home').click();
  third.result('no motion', true);
  third.onend();
  await wait(450);
  assert.equal(fixture.capture, third);
  assert.equal(spoken.length, 2);
  assert.match(element('#hands-status').textContent, /Leaving the tutor/u);
});

test('complete demo follows the voice entry, visual, reassessment, Passport and revision paths', async (t) => {
  const fixture = createTutorFixture();
  const { browser, element, languages, progress, spoken } = fixture;
  browser.location.hash = '';
  globalThis.window = browser;
  globalThis.document = fixture.document;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import('../public/js/app.js?phase-four-demo');
  assert.equal(element('#screen-home').hidden, false);
  assert.equal(element('#screen-tutor').hidden, true);
  assert.equal(element('#nav-home').attributes.get('aria-current'), 'page');
  assert.equal(element('#home-continue').hidden, true);
  assert.equal(element('#passport-first').textContent, '—');

  languages.find(({ dataset }) => dataset.language === 'en').click();
  const send = () => element('#composer').dispatchEvent(new Event('submit', { cancelable: true }));
  function finishVoice(text) {
    fixture.capture.result(text, true);
    fixture.capture.onend();
    send();
    spoken.at(-1).onend();
  }
  element('#start-voice').click();
  assert.equal(element('#screen-tutor').hidden, false);
  assert.equal(element('#screen-home').hidden, true);
  assert.equal(fixture.capture.lang, 'en-IN');
  finishVoice('Explain Newton’s Third Law');
  assert.equal(element('#visual-panel').hidden, false);
  assert.match(element('#visual-detail').textContent, /right skater/u);
  const range = element('#visual-controls').children[0].children[1];
  range.value = '8';
  range.dispatchEvent(new Event('input'));
  assert.match(element('#visual-summary').textContent, /8 N/u);

  element('#microphone').click();
  finishVoice('The heavier skater pushes harder.');
  assert.match(element('#visual-detail').textContent, /wall pushes the hand/u);
  assert.equal(element('#passport-completed').textContent, '0 / 15');
  assert.equal(element('#home-continue').hidden, false);
  element('#microphone').click();
  finishVoice('Both forces are equal and opposite.');

  element('#microphone').click();
  finishVoice('Show my progress');
  assert.equal(browser.location.hash, '#passport');
  assert.equal(element('#screen-passport').hidden, false);
  assert.equal(element('#nav-passport').attributes.get('aria-current'), 'page');
  assert.equal(element('#passport-completed').textContent, '1 / 15');
  const row = element('#passport-mistakes').children[0].children[0].children[0];
  assert.equal(row.children[2].textContent, 'Resolved on reassessment');
  assert.equal(element('#passport-reassessed').textContent, 1);
  element('#ask-passport').click();
  finishVoice('What should I revise next?');
  assert.match(spoken.at(-1).text, /equal force arrows for a heavier skater/u);
  assert.equal(JSON.parse(progress.get(learningStorageKey)).lessons[lesson.id].attempts.length, 2);

  element('#open-settings').click();
  element('#reset-confirm').click();
  assert.equal(element('#home-progress').textContent, '1 / 15');
  element('#reset-open').click();
  element('#reset-cancel').click();
  assert.equal(element('#home-progress').textContent, '1 / 15');
  element('#reset-open').click();
  element('#reset-confirm').click();
  assert.equal(element('#home-progress').textContent, '0 / 15');
  assert.deepEqual(JSON.parse(progress.get(learningStorageKey)).completed, []);
});
