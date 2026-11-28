import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { topics } from '../public/js/topics.js';
import { browserJourneys } from '../evaluation/browser-journeys.mjs';

const chrome = process.env.EDUMATE_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
assert.ok(chrome, 'Set EDUMATE_BROWSER to the Chrome or Edge executable.');
const output = process.env.EDUMATE_QA_OUTPUT;
if (output) await mkdir(output, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'edumate-qa-'));
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0' }, windowsHide: true,
});
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--disable-popup-blocking', '--no-first-run', '--no-default-browser-check',
  ...(process.env.EDUMATE_BROWSER_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], {
  windowsHide: true, stdio: 'ignore',
});
let socket;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function withTimeout(promise, description, ms = 7500) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out: ' + description)), ms);
  })]).finally(() => clearTimeout(timer));
}
async function waitFor(check, description) {
  for (let i = 0; i < 60; i++) {
    try { if (await check()) return; } catch (error) { if (i === 59) throw error; }
    await sleep(100);
  }
  assert.fail('Timed out waiting for ' + description);
}

try {
  const [banner] = await withTimeout(once(server.stdout, 'data'), 'HTTP startup');
  const [, port, build] = String(banner).match(/localhost:(\d+) \(build (\w+)\)/u);
  const base = 'http://127.0.0.1:' + port;
  let debugPort;
  await waitFor(async () => {
    [debugPort] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/u);
    return debugPort;
  }, 'Chromium startup');
  const targets = await (await fetch('http://127.0.0.1:' + debugPort + '/json/list')).json();
  socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await withTimeout(once(socket, 'open'), 'DevTools connection');
  let seq = 0;
  const pending = new Map();
  const errors = [];
  const pageErrors = [];
  const requests = new Map();
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id) {
      const { resolve, reject } = pending.get(id);
      pending.delete(id);
      if (error) reject(new Error(error.message));
      else resolve(result);
    }
    if (method === 'Runtime.exceptionThrown') pageErrors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') pageErrors.push(params.args.map(({ value, description }) => value || description).join(' '));
    if (method === 'Network.requestWillBeSent') requests.set(params.requestId, params.request.url);
    if (method === 'Network.responseReceived' && params.response.status >= 400) errors.push(params.response.status + ' ' + params.response.url);
    if (method === 'Network.loadingFailed' && !params.canceled) errors.push(params.errorText + ' ' + requests.get(params.requestId));
  });
  const cdp = (method, params = {}) => withTimeout(new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  }), method);
  const js = async (expression) => {
    const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    return response.result.value;
  };
  const select = (selector) => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const click = (selector) => js(select(selector) + '.click()');
  const text = (selector) => js(select(selector) + '.textContent.trim()');
  const visible = (selector) => js('Boolean(' + select(selector) + '?.getClientRects().length)');
  const activity = () => js('document.querySelector(".workspace").dataset.activity');
  const act = (value) => click('[data-check-action="' + value + '"]');
  const route = async (name) => {
    await click('#nav-' + name);
    await waitFor(() => visible('#screen-' + name), name + ' route');
  };
  const resize = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const key = async (name, virtualKey) => {
    const code = name === ' ' ? 'Space' : name;
    const options = { key: name, code, windowsVirtualKeyCode: virtualKey, nativeVirtualKeyCode: virtualKey };
    const typed = name === 'Enter' ? '\r' : name === ' ' ? ' ' : '';
    await cdp('Input.dispatchKeyEvent', { type: typed ? 'keyDown' : 'rawKeyDown', ...options, text: typed });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...options });
  };
  const type = async (answer, enter = false) => {
    await js('document.querySelector("#answer").value = ' + JSON.stringify(answer)
      + '; document.querySelector("#answer").dispatchEvent(new Event("input")); document.querySelector("#answer").focus();');
    if (enter) await key('Enter', 13);
    else await click('#send');
    await waitFor(() => js('document.querySelector("#answer").value === ""'), 'single submission');
  };
  const stopAudio = async () => { if (await visible('#stop-tutor-audio')) await click('#stop-tutor-audio'); };
  const snapshot = async (name) => {
    if (!output) return;
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(output, name + '.png'), Buffer.from(data, 'base64'));
  };
  const navigate = async (url) => {
    await cdp('Page.navigate', { url });
    await waitFor(() => js('document.querySelectorAll(".topic-option").length === 15'), 'browser application');
  };
  const set = (selector, value) => js('(() => { const node = ' + select(selector) + '; node.value = ' + JSON.stringify(value)
    + '; node.dispatchEvent(new Event("change")); })()');
  const setupEnglish = async () => {
    await click('#open-settings');
    await click('[data-language="en"]');
    await set('#recognition-language', 'hi-IN');
    await set('#playback-speed', '1.05');
    await key('Escape', 27);
    await waitFor(() => js('document.activeElement.id === "open-settings"'), 'Settings focus restoration');
  };
  const selectTopic = async (topic) => {
    await route('explore');
    await js('Array.from(document.querySelectorAll(".topic-option"))[' + topics.indexOf(topic) + '].closest("details").open = true');
    await js('Array.from(document.querySelectorAll(".topic-option"))[' + topics.indexOf(topic) + '].click()');
    await waitFor(() => visible('#screen-tutor'), 'topic routing');
    assert.equal(await text('#current-topic'), topic.languages.en.title);
  };

  await Promise.all(['Page.enable', 'Runtime.enable', 'Network.enable'].map((method) => cdp(method)));
  await resize(1440, 1050);
  await navigate(base);
  console.log('Connected to Chromium and opened build ' + build);
  assert.equal(await text('#release-build'), build);
  assert.deepEqual(await (await fetch(base + '/healthz')).json(), { status: 'ok', build });
  assert.equal(await text('#home-progress'), '0 / 15');
  await setupEnglish();
  await snapshot('home');
  await click('#skip-to-content');
  assert.equal(await js('document.activeElement.id'), 'main-content');
  await click('#home-passport');
  assert.equal(await text('#passport-first'), '—');
  await click('#brand-home');
  await click('#home-explore');
  assert.ok(await visible('#screen-explore'));
  await route('home');
  await click('.subject-tile');
  assert.equal(await js('document.activeElement.tagName'), 'SUMMARY');
  await js('history.back()');
  await waitFor(() => visible('#screen-home'), 'Back');
  await js('history.forward()');
  await waitFor(() => visible('#screen-explore'), 'Forward');
  for (let index = 0; index < 4; index++) {
    const group = 'document.querySelectorAll(".topic-group")[' + index + ']';
    await js(group + '.querySelector("summary").focus()');
    const wasOpen = await js(group + '.open');
    await key('Enter', 13);
    assert.equal(await js(group + '.open'), !wasOpen);
    await key('Enter', 13);
    assert.equal(await js(group + '.open'), wasOpen);
    await route('home');
    await js('document.querySelectorAll(".subject-tile")[' + index + '].focus()');
    await key('Enter', 13);
    assert.ok(await visible('#screen-explore'));
    assert.equal(await js('document.activeElement.parentElement === ' + group), true);
  }
  await js('location.hash = "#unknown"');
  await waitFor(() => visible('#screen-home'), 'invalid route');
  await navigate(base + '/?route=deep#passport');
  assert.ok(await visible('#screen-passport'));
  await route('tutor');
  await type('<img src="/never-requested" onerror="throw 1">', true);
  assert.match(await text('#transcript'), /<img src=/u);
  assert.equal(await js('document.querySelectorAll("#transcript img").length'), 0);

  await type('Newton’s Third Law', true);
  await stopAudio();
  assert.match(await text('#visual-detail'), /skater/u);
  const skaterForces = await text('#visual-summary');
  await js('document.querySelector("#visual-controls input").focus()');
  await key('ArrowRight', 39);
  assert.notEqual(await text('#visual-summary'), skaterForces);
  await type('The heavier skater pushes harder.');
  await stopAudio();
  assert.match(await text('#visual-detail'), /wall/u);
  assert.match(await text('#check-feedback'), /heavier/u);
  assert.deepEqual(await js('Array.from(document.querySelectorAll("#loop li"), el => el.dataset.stageState)'), [
    'completed', 'completed', 'completed', 'completed', 'completed', 'active', 'pending', 'completed', 'completed',
  ]);
  await js('window.scrollTo(0, 0)');
  await snapshot('reassessment');
  await js('document.querySelector("#understanding-check").scrollIntoView({block:"center"})');
  await snapshot('adaptation');
  await type('The forces are equal in magnitude and opposite in direction, acting on different objects.');
  await stopAudio();
  assert.equal(await text('#progress-count'), '1 / 15');
  assert.deepEqual(await js('Array.from(document.querySelectorAll("#loop li"), el => el.dataset.stageState)'), Array(9).fill('completed'));
  await type('Open Learning Passport');
  assert.ok(await visible('#screen-passport'));
  assert.match(await text('#passport-mistakes'), /resolved/i);
  assert.match(await text('#passport-revision-copy'), /arrows/u);
  await js('window.scrollTo(0, 0)');
  await snapshot('passport');
  await navigate(base + '/?route=refresh#passport');
  assert.equal(await text('#passport-completed'), '1 / 15');
  await click('#passport-revision');
  assert.ok(await visible('#screen-tutor'));
  await stopAudio();
  await type('What should I revise next?');
  assert.match(await text('#transcript'), /Draw equal force arrows/u);
  await route('home');
  await click('#home-revision');
  assert.ok(await visible('#screen-tutor'));

  const direct = [
    'It keeps the same velocity until an unbalanced force acts.', 'Acceleration halves because acceleration is force divided by mass.',
    'Equal forces in opposite directions.', 'They fall in downward acceleration and they may Falls with same acceleration if a resistance is negligible.',
    'The current doubles and the resistance stays the same.', 'Acidic, because its pH is under 7.',
    'Gas bubbles appear. A new substance forms.', 'Eight electrons. Proton number identifies the element.',
    'Plants use water and carbon dioxide to make sugar.', 'Oxygen and glucose give cells usable energy.',
    'Genetic information is DNA and the membrane regulates exchange.', 'It is tall and it can pass on the recessive allele.',
    'x = 5. Subtract 3 from both sides.', '2 and 3.', '5 metres. Add the squares.',
  ];
  for (const [index, topic] of topics.entries()) {
    await selectTopic(topic);
    if (topic.id === 'newtons-third-law') continue;
    await stopAudio();
    if (await visible('#visual-panel')) {
      const before = await text('#visual-summary');
      const checkbox = await js('Boolean(document.querySelector("#visual-controls input[type=checkbox]"))');
      await js('document.querySelector("#visual-controls input").focus()');
      await key(checkbox ? ' ' : 'ArrowRight', checkbox ? 32 : 39);
      assert.notEqual(await text('#visual-summary'), before, topic.id);
    }
    await type(direct[index]);
    assert.match(await text('#check-feedback'), /^Correct/u, topic.id);
    assert.match(await text('#check-feedback'), /every required concept/u, topic.id);
    if (topic.id === 'gravitation') {
      const question = 'Compare which forces act on a flat page and a crumpled page falling through air.';
      assert.equal(await text('#check-question'), question);
      await type("I don't know.");
      assert.match(await text('#transcript'), /flat page generally has greater drag/u);
      assert.equal(await text('#check-question'), question);
      await snapshot('revision');
      await type('Skip for now');
      await navigate(base + '/?test=revision-refresh#home');
      await click('#home-continue');
      await type('Continue learning');
      assert.equal(await text('#check-question'), question);
      await type('Gravity acts downwards and drag acts upwards on both pages. The flat page has more drag at the same speed.');
      assert.match(await text('#check-question'), /reviewed/iu);
      assert.equal(await js('JSON.parse(localStorage.getItem("edumate-voice.learning.v2")).lessons.gravitation.attempts.length'), 1);
    }
  }
  assert.equal(await text('#progress-count'), '15 / 15');
  await route('passport');
  assert.equal(await text('#passport-completed'), '15 / 15');
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await resize(width, 960);
    for (const name of ['home', 'tutor', 'explore', 'passport']) {
      await route(name);
      assert.ok(await js('document.documentElement.scrollWidth <= innerWidth + 1'), name + ' overflow at ' + width);
      if (name === 'home') {
        assert.ok(await js(`(() => {
          const title = document.querySelector('#screen-home h1');
          const range = document.createRange();
          range.selectNodeContents(title);
          const bounds = range.getBoundingClientRect();
          const label = document.querySelector('.hero-kicker [data-ui="homeLevel"]');
          const labelBounds = label.getBoundingClientRect();
          return bounds.left >= 0 && bounds.right <= innerWidth + 1
            && labelBounds.bottom <= bounds.top && label.scrollWidth <= label.clientWidth + 1;
        })()`), 'Home headline fits at ' + width);
      }
    }
  }
  await resize(390, 844);
  await route('tutor');
  await js('document.documentElement.style.fontSize = "200%"');
  assert.ok(await js('document.documentElement.scrollWidth <= innerWidth + 1'), '390px and 200% text');
  await js('document.documentElement.style.removeProperty("font-size")');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await js('getComputedStyle(document.querySelector(".waveform i")).animationName'), 'none');
  await click('#open-settings');
  await click('#reset-open');
  await click('#reset-cancel');
  assert.equal(await js('document.activeElement.id'), 'reset-open');
  await click('#reset-open');
  await click('#reset-confirm');
  assert.match(await text('#reset-status'), /clear/i);
  await click('#close-settings');
  await route('home');
  assert.equal(await text('#home-progress'), '0 / 15');

  await route('tutor');
  await type('Newton’s First Law');
  await type('Zero net force does not imply zero motion.');
  assert.match(await text('#transcript'), /can be moving even when its net force is zero/u);
  await act('hint');
  await act('answer');
  assert.match(await text('#check-question'), /toy cart/u);
  await act('simpler');
  await act('repeat-question');
  await act('answer');
  assert.match(await text('#check-question'), /puck/u);
  await act('skip');
  assert.ok(await visible('[data-check-action="continue"]'));
  await act('continue');
  assert.match(await text('#check-question'), /puck/u);
  await act('dont-know');
  await act('another');
  await act('answer');
  assert.match(await text('#check-question'), /Guided practice/u);
  await act('continue');
  await route('home');
  assert.match(await text('#home-practice'), /^1 \/ 15/u);
  await click('#home-continue');
  assert.match(await text('#check-question'), /puck/u);
  await click('#restart');
  assert.ok(!(await visible('#understanding-check')));

  await js('localStorage.clear()');
  await navigate(base + '/?test=varied-reassessment#tutor');
  await setupEnglish();
  const askForTopic = new Map([
    ['gravitation', 'Teach me gravitation'],
    ['photosynthesis', 'Explain photosynthesis'],
    ['heredity', 'Tell me about heredity'],
  ]);
  for (const [index, topic] of topics.entries()) {
    const [wrong, misconception, correction] = browserJourneys[index];
    if (askForTopic.has(topic.id)) {
      await route('tutor');
      await type(askForTopic.get(topic.id));
      assert.equal(await text('#current-topic'), topic.languages.en.title);
    } else await selectTopic(topic);
    await type(wrong);
    assert.match(await text('#check-feedback'), /Misconception/u, topic.id);
    assert.equal(await js('document.querySelectorAll("#loop li")[5].dataset.stageState'), 'active', topic.id);
    if (topic.id === 'photosynthesis') {
      await type('The leaves absorb water and carbon dioxide to produce sugar. Glucose isn’t formed.');
      assert.match(await text('#check-feedback'), /^Conflicting claims/u);
      assert.match(await text('#check-question'), /food does the leaf make/u);
      const stored = await js('JSON.parse(localStorage.getItem("edumate-voice.learning.v2"))');
      assert.equal(stored.completed.includes(topic.id), false);
      assert.equal(stored.lessons[topic.id].attempts.length, 1);
      assert.deepEqual(stored.lastLesson.disputed, ['makes-sugar']);
      await navigate(base + '/?test=dispute-refresh#home');
      await click('#home-continue');
      assert.match(await text('#check-question'), /food does the leaf make/u);
    }
    if (index % 3 === 1) {
      await type('Could you say the question another way?');
      assert.match(await text('#check-feedback'), /^Help requested/u, topic.id);
    }
    const responseTurns = [correction].flat();
    for (const [turn, response] of responseTurns.entries()) {
      await type(response);
      if (turn < responseTurns.length - 1) assert.match(await text('#check-feedback'), /^Partly correct/u, topic.id);
    }
    assert.match(await text('#check-feedback'), /^Correct with help/u, topic.id);
    assert.equal(await text('#check-title'), 'Revision practice', topic.id);
    const practice = await text('#check-question');
    await act('dont-know');
    assert.equal(await text('#check-question'), practice, topic.id);
    const savedAttempts = 'JSON.parse(localStorage.getItem("edumate-voice.learning.v2")).lessons['
      + JSON.stringify(topic.id) + '].attempts';
    const beforeRevision = await js(savedAttempts);
    await act('answer');
    assert.match(await text('#check-question'), /reviewed/iu, topic.id);
    assert.deepEqual(await js(savedAttempts), beforeRevision, topic.id);
    await route('passport');
    assert.equal(await text('#passport-completed'), (index + 1) + ' / 15', topic.id);
    assert.equal(await text('#passport-reassessed'), String(index + 1), topic.id);
    assert.equal(await js('document.querySelectorAll("#passport-mistakes .evidence-status").length'), index + 1);
    assert.match(await text('#passport-mistakes'), /Resolved on reassessment/u, topic.id);
    assert.ok(await visible('#passport-revision'), topic.id);
    assert.equal(await text('#passport-revision-copy strong'), topic.languages.en.title, topic.id);
    const evidence = await js('JSON.parse(localStorage.getItem("edumate-voice.learning.v2")).lessons['
      + JSON.stringify(topic.id) + '].attempts');
    assert.equal(evidence[0].misconception, misconception, topic.id);
    assert.equal(evidence.at(-1).completed, true, topic.id);
    assert.equal(evidence.at(-1).stage, 'reassessment', topic.id);
  }
  await navigate(base + '/?test=varied-refresh#passport');
  assert.equal(await text('#passport-completed'), '15 / 15');
  assert.equal(await text('#passport-reassessed'), '15');
  assert.match(await text('#passport-misconception-count'), /15 resolved/u);
  assert.notEqual(await text('#passport-revision-copy'), '');
  console.log('All 15 varied browser journeys diagnosed, adapted, reassessed, saved resolved evidence, and reviewed without new credit.');

  const earned = await js('localStorage.getItem("edumate-voice.learning.v2")');
  await js('localStorage.clear()');
  await navigate(base + '/?test=second-tab#passport');
  assert.equal(await text('#passport-completed'), '0 / 15');
  // Use a second same-origin context to dispatch a real browser storage event.
  await js('window.crossTab = window.open("about:blank", "cross-tab-release"); '
    + 'crossTab.localStorage.setItem("edumate-voice.learning.v2", ' + JSON.stringify(earned) + ')');
  await waitFor(async () => await text('#passport-completed') === '15 / 15', 'cross-tab learning update');
  await js('crossTab.close()');

  await click('#open-settings');
  for (const [locale, topic, label] of [
    ['hi', 'गुरुत्वाकर्षण', /गुरुत्वाकर्षण/u],
    ['hinglish', 'photosynthesis samjhao', /Photosynthesis/iu],
    ['auto', 'प्रकाश संश्लेषण', /प्रकाश संश्लेषण/u],
  ]) {
    await click('[data-language="' + locale + '"]');
    await key('Escape', 27);
    await route('tutor');
    await type(topic);
    assert.match(await text('#current-topic'), label);
    await click('#open-settings');
  }
  await key('Escape', 27);

  await js('localStorage.clear()');
  await navigate(base + '/?test=quota-fallback#home');
  await setupEnglish();
  await js('window.originalSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function(key, value) { '
    + 'if (key === "edumate-voice.learning.v2") throw new DOMException("QA quota", "QuotaExceededError"); '
    + 'return originalSetItem.call(this, key, value); }');
  await selectTopic(topics[0]);
  await type(direct[0]);
  assert.equal(await text('#progress-count'), '1 / 15');
  assert.match(await text('#progress-text'), /completed in this session/u);
  await type("I don't know.");
  await route('passport');
  assert.equal(await text('#passport-completed'), '1 / 15');
  assert.equal(await js('localStorage.getItem("edumate-voice.learning.v2")'), null);
  await js('Storage.prototype.setItem = originalSetItem');

  // Recognition and synthesis events are injected in this second, isolated run.
  function installSpeechFixtures() {
    let capture;
    let playing;
    let count = 0;
    class Recognition {
      start() { capture = this; count++; queueMicrotask(() => this.onstart()); }
      stop() { queueMicrotask(() => this.onend()); }
      abort() { queueMicrotask(() => this.onend()); }
    }
    window.SpeechRecognition = Recognition;
    window.SpeechSynthesisUtterance = class Utterance {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'hi-IN' }, { lang: 'en-IN' }],
      addEventListener() {},
      speak(message) { playing = message; queueMicrotask(() => message.onstart()); },
      cancel() { playing = null; },
      pause() {},
      resume() {},
    } });
    window.releaseVoiceFixture = {
      get count() { return count; },
      get locale() { return capture.lang; },
      deliver(text, confidence = 0.98, final = true) {
        const segment = [{ transcript: text, confidence }];
        segment.isFinal = final;
        capture.onresult({ results: [segment] });
      },
      endCapture() { capture.onend(); },
      endPlayback() { const current = playing; playing = null; current?.onend(); },
      error() { capture.onerror({ error: 'not-allowed' }); capture.onend(); },
    };
  }
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: '(' + installSpeechFixtures.toString() + ')()' });
  await js('localStorage.clear()');
  await navigate(base + '/?test=simulated-voice#home');
  await setupEnglish();
  await click('#start-voice');
  await waitFor(async () => await activity() === 'listening', 'Home microphone');
  assert.equal(await js('releaseVoiceFixture.locale'), 'hi-IN');
  const voiceTurn = async (line, start = true) => {
    if (start) await click('#microphone');
    await waitFor(async () => await activity() === 'listening', 'voice capture');
    await js('releaseVoiceFixture.deliver(' + JSON.stringify(line) + ')');
    assert.equal(await js('document.querySelector("#answer").value'), line);
    await click('#microphone');
    await waitFor(async () => ['review', 'provisional'].includes(await activity()), 'voice review');
    await click('#send');
  };
  await voiceTurn('न्यूटन की तीसरी', false);
  assert.match(await text('#check-question'), /skaters/u);
  assert.ok(await js('document.querySelector("#microphone").disabled'));
  await click('#pause-tutor-audio');
  assert.equal(await activity(), 'pausedAudio');
  await click('#pause-tutor-audio');
  await js('releaseVoiceFixture.endPlayback()');
  await click('#replay-current');
  await stopAudio();
  await js('document.querySelector(".replay-button").click()');
  assert.equal(await activity(), 'speaking');
  await js('releaseVoiceFixture.endPlayback()');
  await voiceTurn('The heavier skater pushes harder.');
  assert.match(await text('#visual-detail'), /wall/u);
  await js('releaseVoiceFixture.endPlayback()');
  await voiceTurn('The pushes are equal and opposite, but they are unequal in strength.');
  assert.match(await text('#check-feedback'), /^Conflicting claims/u);
  assert.match(await text('#check-question'), /which push is stronger/iu);
  assert.equal(await text('#progress-count'), '0 / 15');
  await js('releaseVoiceFixture.endPlayback()');
  await voiceTurn('The forces are equal in magnitude and opposite in direction, acting on different objects.');
  await js('releaseVoiceFixture.endPlayback()');
  const voiceRevision = await text('#check-question');
  await voiceTurn("I don't know.");
  assert.equal(await text('#check-question'), voiceRevision);
  assert.equal(await text('#progress-count'), '1 / 15');
  await js('releaseVoiceFixture.endPlayback()');
  await voiceTurn('Open Learning Passport');
  assert.ok(await visible('#screen-passport'));
  assert.equal(await text('#passport-completed'), '1 / 15');
  assert.match(await text('#passport-mistakes'), /resolved/i);
  await click('#ask-passport');
  await voiceTurn('What should I revise next?', false);
  assert.match(await text('#transcript'), /Draw equal force arrows/u);
  await js('releaseVoiceFixture.endPlayback()');
  await click('#open-settings');
  await click('#settings-hands');
  await waitFor(async () => await activity() === 'listening', 'hands-free opt-in');
  await js('releaseVoiceFixture.deliver("Newton’s First Law"); releaseVoiceFixture.endCapture()');
  await waitFor(async () => await activity() === 'speaking', 'automatic reply');
  await js('releaseVoiceFixture.endPlayback()');
  await waitFor(async () => await activity() === 'listening', 'listening after playback');
  await js('releaseVoiceFixture.deliver("It could be zero."); releaseVoiceFixture.endCapture()');
  assert.match(await text('#transcript'), /keep the same velocity or stop/u);
  await js('releaseVoiceFixture.endPlayback()');
  await waitFor(async () => await activity() === 'listening', 'listening after academic uncertainty');
  await js('releaseVoiceFixture.deliver("some motion", 0.2); releaseVoiceFixture.endCapture()');
  assert.match(await text('#hands-status'), /Check and send the transcript/u);
  await type('It continues at constant speed.');
  await js('releaseVoiceFixture.endPlayback()');
  await waitFor(async () => await activity() === 'listening', 'listening after edited review');
  await js('releaseVoiceFixture.deliver(' + JSON.stringify(direct[0]) + '); releaseVoiceFixture.endCapture()');
  assert.equal(await text('#check-title'), 'Revision practice');
  const handsFreeRevision = await text('#check-question');
  await js('releaseVoiceFixture.endPlayback()');
  await waitFor(async () => await activity() === 'listening', 'listening after completion');
  await js(`releaseVoiceFixture.deliver("I don't know."); releaseVoiceFixture.endCapture()`);
  assert.equal(await text('#check-question'), handsFreeRevision);
  await js('releaseVoiceFixture.endPlayback()');
  await waitFor(async () => await activity() === 'listening', 'listening after revision help');
  await click('#hands-toggle');
  assert.match(await text('#hands-status'), /paused/i);
  await click('#hands-stop');
  assert.equal(await text('#hands-status'), '');
  await click('#microphone');
  await js('releaseVoiceFixture.error()');
  assert.match(await text('#status'), /permission|blocked/i);
  for (const line of ['Give me a hint', 'Explain differently', 'Repeat question', 'Try another question', 'I don’t know',
    'Show correct answer', 'Skip for now', 'Continue learning']) {
    await voiceTurn(line);
    if (line === 'Skip for now') assert.ok(await visible('[data-check-action="continue"]'));
    if (line === 'Continue learning') assert.ok(await visible('[data-check-action="hint"]'));
    await js('releaseVoiceFixture.endPlayback()');
  }

  assert.deepEqual(pageErrors, []);
  const assetErrors = errors.filter((entry) => !entry.endsWith('/favicon.ico'));
  assert.deepEqual(assetErrors, []);
  console.log('Typed and rendered Chromium checks passed for build ' + build
    + '. All 15 checks, 24 route/width combinations, six diagram controls, language settings, cross-tab progress and quota fallback.');
  console.log('Injected events in Chromium passed the voice judging flow, review, pause, playback interlock and hands-free recovery.');
} finally {
  socket?.close();
  browser.kill();
  server.kill();
}
