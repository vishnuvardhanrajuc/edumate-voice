import { advanceLesson, beginLesson, createSession } from './engine.js';
import { lesson } from './lesson.js';
import { checkpointFor, learningStorageKey, readLearning, recordLearning, resetLearning, saveLearning } from './progress.js';
import { createRecognition, createSpeaker, recognitionMessage } from './speech.js';
import { voiceCopy } from './voice-copy.js';
import { detectInputLanguage, recognitionLanguage, responseLanguage } from './language.js';
import { languageInstruction } from './conversation.js';
import { createHandsFree } from './hands-free.js';
import { defaultTopic, getTopic, topics } from './topics.js';
import { createNavigation } from './navigation.js';
import { personalizedCommand, personalizedTurn, resumeLesson } from './personalization.js';
import { createStudySurfaces, practiceStatus } from './study-surfaces.js';
import { createVisualPanel } from './visuals.js';
import { createCheckPanel } from './check-panel.js';
import { questionVariant } from './coaching.js';
import { htmlLanguage, interfaceCopy, localizeInterface } from './ui-copy.js';
import { describeRevision, revisionLabels } from './revision-practice.js';

const workspace = document.querySelector('.workspace');
const transcript = document.querySelector('#transcript');
const composer = document.querySelector('#composer');
const input = document.querySelector('#answer');
const sendButton = document.querySelector('#send');
const microphone = document.querySelector('#microphone');
const micLabel = document.querySelector('#mic-label');
const status = document.querySelector('#status');
const voiceNote = document.querySelector('#voice-note');
const restart = document.querySelector('#restart');
const replayCurrent = document.querySelector('#replay-current');
const pauseTutorAudio = document.querySelector('#pause-tutor-audio');
const stopTutorAudio = document.querySelector('#stop-tutor-audio');
const languageButtons = document.querySelectorAll('[data-language]');
const recognitionSetting = document.querySelector('#recognition-language');
const playbackSpeed = document.querySelector('#playback-speed');
const settingsDialog = document.querySelector('#settings-dialog');
const settingsHands = document.querySelector('#settings-hands');
const resetBox = document.querySelector('#reset-confirmation');
const resetStatus = document.querySelector('#reset-status');
const handsToggle = document.querySelector('#hands-toggle');
const handsStop = document.querySelector('#hands-stop');
const handsStatus = document.querySelector('#hands-status');
const loop = document.querySelectorAll('#loop li');
const loopLabels = document.querySelectorAll('[data-loop-label]');
const loopDescriptions = document.querySelectorAll('[data-loop-description]');
const meter = document.querySelector('#progress-meter');
const progressCount = document.querySelector('#progress-count');
const progressText = document.querySelector('#progress-text');
const topicLibrary = document.querySelector('#topic-library');
const topicLibraryTitle = document.querySelector('#topic-library-title');
const topicLibraryHelp = document.querySelector('#topic-library-help');
const topicGroups = document.querySelector('#topic-groups');
const currentTopicName = document.querySelector('#current-topic');
const tutorStage = document.querySelector('#tutor-stage');
const libraryGroups = new Map();
const libraryButtons = new Map();

const recognition = createRecognition(window);
const speaker = createSpeaker(window);
let storage;
try {
  storage = window.localStorage;
  storage?.getItem(learningStorageKey);
} catch {
  // Learning still works when the browser blocks storage access.
  storage = undefined;
}
let learning = readLearning(storage);
let stored = Boolean(storage);
let session = createSession();
let language = 'hi';
let preference = 'hi';
let lastInput = null;
let welcomeMessage;
let starterButton;
let capture = 'idle';
let draft = '';
let review = null;
let micError = '';
let playing = null;
let speaking = false;
let clarification = false;
let playbackError = '';
let renderedLearning;
let renderedLanguage;
let passport;
let lastCheck = null;
let capturedPreview = '';
const settingsKey = 'edumate-voice.settings.v1';
const uiLanguage = () => preference === 'auto' ? language : preference;

try {
  const saved = JSON.parse(storage.getItem(settingsKey));
  if (['hi', 'en', 'hinglish', 'auto'].includes(saved?.preference)) preference = saved.preference;
  if (['auto', 'hi-IN', 'en-IN'].includes(saved?.recognition)) recognitionSetting.value = saved.recognition;
  if (['0.75', '0.92', '1.05', '1.2'].includes(saved?.speed)) playbackSpeed.value = saved.speed;
  language = responseLanguage(preference, null);
} catch {
  // Speech settings remain usable for the session when storage is blocked.
}

function saveSettings() {
  try {
    storage.setItem(settingsKey, JSON.stringify({ preference, recognition: recognitionSetting.value, speed: playbackSpeed.value }));
  } catch {
    // Settings still apply to the current session.
  }
}

const voiceMessages = {
  en: { unavailable: 'Speech playback is unavailable. Read the tutor’s replies.', 'missing-hindi': 'A Hindi voice is unavailable. Read replies or try English audio.', error: 'Audio could not play. Read the tutor’s replies.' },
  hi: { unavailable: 'इस ब्राउज़र में आवाज़ नहीं चलेगी। ट्यूटर का जवाब पढ़ें।', 'missing-hindi': 'हिंदी की आवाज़ उपलब्ध नहीं है। जवाब पढ़ें या अंग्रेज़ी आज़माएँ।', error: 'आवाज़ नहीं चली। ट्यूटर का जवाब पढ़ें।' },
  hinglish: { unavailable: 'Yeh browser audio nahi chala sakta. Tutor ka reply padho.', 'missing-hindi': 'Hindi voice available nahi hai. Reply padho ya English try karo.', error: 'Audio nahi chala. Tutor ka reply padho.' },
};

const handsFree = createHandsFree({
  canListen: () => navigation.current === 'tutor' && !document.hidden && recognition.available
    && capture === 'idle' && !playing && !input.value.trim(),
  listen: startCapture,
  onChange: updateComposer,
});

const navigation = createNavigation(window, document, (route, previous) => {
  document.title = 'EduMate Voice · ' + interfaceCopy(uiLanguage())[route];
  if (previous === 'tutor') {
    handsFree.pause('navigation');
    cancelListening();
  }
  if (previous) {
    stopPlayback();
    updateComposer();
  }
});
const drawVisual = createVisualPanel(document.querySelector('#visual-panel'), document);
const renderCheck = createCheckPanel(document, (action, label) => submit(label, { checkCommand: action }));
const renderStudy = createStudySurfaces(document, {
  browse(subject) {
    navigation.show('explore');
    const group = libraryGroups.get(subject);
    group.details.open = true;
    group.summary.focus();
  },
  revise: (recommendation) => submit('Start a revision session', { personal: 'revision', recommendation }),
  openTopic: (topic) => submit(topic.languages[language].title, { topic }),
});

function currentActivity() {
  if (capture !== 'idle') return capture;
  if (playing) return speaker.paused ? 'pausedAudio' : speaking ? 'speaking' : 'preparing';
  if (micError) return 'error';
  if (review && input.value.trim()) return review.provisional ? 'provisional' : 'review';
  if (clarification) return 'clarification';
  return recognition.available ? 'ready' : 'unavailable';
}

function updateComposer() {
  renderCheck({ session, topic: getTopic(session.topicId), language, assessment: lastCheck, busy: capture !== 'idle' });
  const activity = currentActivity();
  const copy = voiceCopy[language];
  workspace.dataset.activity = activity;
  const message = activity === 'error' ? recognitionMessage(micError, language) : copy[activity];
  status.lang = lesson.languages[language].htmlLang;
  if (status.textContent !== message) status.textContent = message;

  const recording = capture === 'starting' || capture === 'listening';
  const label = recording ? copy.finish : copy.speak;
  if (micLabel.textContent !== label) micLabel.textContent = label;
  microphone.lang = lesson.languages[language].htmlLang;
  microphone.setAttribute('aria-label', label);
  input.readOnly = capture !== 'idle';
  microphone.disabled = !recognition.available || capture === 'processing' || Boolean(playing);
  sendButton.disabled = capture !== 'idle' || !input.value.trim();
  handsToggle.disabled = !recognition.available;
  handsToggle.textContent = { off: copy.handsStart, active: copy.handsPause, paused: copy.handsResume }[handsFree.state];
  handsStop.hidden = handsFree.state === 'off';
  handsStop.textContent = copy.handsStop;
  settingsHands.disabled = !recognition.available;
  settingsHands.textContent = { off: copy.handsStart, active: copy.handsPause, paused: copy.handsResume }[handsFree.state];
  stopTutorAudio.hidden = !playing;
  stopTutorAudio.textContent = interfaceCopy(uiLanguage()).stopAudio;
  pauseTutorAudio.hidden = !playing || !speaker.canPause;
  pauseTutorAudio.textContent = speaker.paused ? copy.resumeAudio : copy.pauseAudio;
  replayCurrent.disabled = capture !== 'idle' || ['listen', 'confirm'].includes(session.step)
    || speaker.availability(lesson.languages[language].voiceLang) !== 'ready';
  const handsMessage = {
    off: '', active: copy.handsActive,
    paused: `${copy.handsPaused} · ${copy.pauseReasons[handsFree.reason] || copy.pauseReasons.manual}`,
  }[handsFree.state];
  handsToggle.dataset.state = handsFree.state;
  handsStatus.lang = lesson.languages[language].htmlLang;
  if (handsStatus.textContent !== handsMessage) handsStatus.textContent = handsMessage;
  for (const { button } of libraryButtons.values()) button.disabled = capture !== 'idle';
}

function setCapture(state) {
  capture = state;
  updateComposer();
  updateVoiceNote();
}

function updateVoiceNote() {
  const voiceState = speaker.availability(lesson.languages[language].voiceLang);
  voiceNote.textContent = voiceMessages[language][playbackError ? 'error' : voiceState] || '';
  voiceNote.lang = htmlLanguage(language);
  voiceNote.hidden = !voiceNote.textContent;
  for (const button of transcript.querySelectorAll('[data-voice-lang]')) {
    button.disabled = capture !== 'idle' || speaker.availability(button.dataset.voiceLang) !== 'ready';
  }
}

function stopPlayback() {
  speaker.stop();
  if (playing) playing.textContent = playing.dataset.idleLabel || 'Read aloud';
  playing = null;
  speaking = false;
}

function play(paragraphs, voiceLang, button) {
  if (capture !== 'idle') return;
  const alreadyPlaying = playing === button;
  stopPlayback();
  if (alreadyPlaying || button.disabled) {
    updateComposer();
    handsFree.pause(alreadyPlaying ? 'audio' : 'noVoice');
    return;
  }

  playbackError = '';
  updateVoiceNote();
  playing = button;
  button.textContent = interfaceCopy(uiLanguage()).stopAudio;
  updateComposer();
  if (!speaker.speak(paragraphs.join(' '), voiceLang, {
    rate: Number(playbackSpeed.value) || 0.92,
    onStart() {
      speaking = true;
      updateComposer();
    },
    onFinish(error) {
      playing = null;
      speaking = false;
      button.textContent = button.dataset.idleLabel || 'Read aloud';
      playbackError = error || '';
      updateVoiceNote();
      updateComposer();
      if (error) handsFree.pause('noVoice');
      else handsFree.queue();
    },
  })) {
    stopPlayback();
    updateComposer();
    handsFree.pause('noVoice');
  }
}

function updateProgress() {
  const locale = uiLanguage();
  if (renderedLearning !== learning || renderedLanguage !== locale) {
    passport = renderStudy(learning, locale);
    renderedLearning = learning;
    renderedLanguage = locale;
  }
  const copy = voiceCopy[locale];
  meter.max = topics.length;
  meter.value = passport.completed;
  progressCount.textContent = `${passport.completed} / ${topics.length}`;
  progressText.lang = htmlLanguage(locale);
  const started = {
    en: `${passport.started} of ${topics.length} topics started`,
    hi: `${topics.length} में से ${passport.started} विषय शुरू किए`,
    hinglish: `${topics.length} mein se ${passport.started} topics shuru hue`,
  }[locale];
  progressText.textContent = `${started} · ${stored ? copy.progressSaved : copy.progressSession}`;
}

function buildLibrary() {
  for (const topic of topics) {
    if (!libraryGroups.has(topic.subject)) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      details.className = 'topic-group';
      details.open = topic.subject === defaultTopic.subject;
      details.append(summary);
      topicGroups.append(details);
      libraryGroups.set(topic.subject, { details, summary });
    }
    const button = document.createElement('button');
    const title = document.createElement('strong');
    const description = document.createElement('small');
    const completion = document.createElement('span');
    completion.className = 'topic-completed';
    button.type = 'button';
    button.className = 'topic-option';
    button.append(title);
    button.append(description);
    button.append(completion);
    button.addEventListener('click', () => submit(topic.languages[language].title, { topic }));
    libraryGroups.get(topic.subject).details.append(button);
    libraryButtons.set(topic.id, { button, title, description, completion });
  }
}

function updateTopicLibrary() {
  const active = getTopic(session.topicId);
  const locale = uiLanguage();
  const labels = voiceCopy[locale];
  const htmlLang = htmlLanguage(locale);
  topicLibrary.lang = htmlLang;
  topicLibraryTitle.textContent = labels.library;
  topicLibraryHelp.textContent = labels.libraryHelp;
  for (const [subject, { summary }] of libraryGroups) summary.textContent = labels.subjectNames[subject];
  for (const topic of topics) {
    const { button, title, description, completion } = libraryButtons.get(topic.id);
    const copy = topic.languages[locale];
    title.textContent = copy.title;
    description.textContent = `${labels.classLabel} ${topic.grade} · ${copy.objective}`;
    const state = passport.topicStates[topic.id];
    completion.textContent = practiceStatus(state, locale);
    completion.hidden = !state.started;
    if (topic === active && !['listen', 'confirm'].includes(session.step)) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  currentTopicName.lang = htmlLanguage(language);
  currentTopicName.textContent = active.languages[language].title;
}

function updateLoop() {
  const states = Array(9).fill('pending');
  const labels = interfaceCopy(uiLanguage());
  const locale = uiLanguage();
  const words = {
    en: ['Completed', 'Active', 'Pending', 'Not needed', 'Paused', 'Complete', 'Remember', 'Recommend', 'Check complete', 'Record check evidence', 'Suggest the next practice'],
    hi: ['पूरा', 'चल रहा है', 'बाकी', 'ज़रूरी नहीं', 'रुका है', 'पूर्ण करें', 'याद रखें', 'सुझाव दें', 'समझ जाँच पूरी', 'जाँच का नतीजा सहेजें', 'अगले अभ्यास का सुझाव'],
    hinglish: ['Complete', 'Chal raha hai', 'Baaki', 'Zaroori nahi', 'Pause hai', 'Complete', 'Remember', 'Recommend', 'Samajh check poora', 'Check result save karo', 'Agla practice suggest karo'],
  }[locale];
  const attention = { en: 'Needs attention', hi: 'ध्यान दें', hinglish: 'Dhyan do' }[locale];
  const status = Object.fromEntries(['completed', 'active', 'pending', 'not-needed', 'paused', 'attention']
    .map((key, i) => [key, i === 5 ? attention : words[i]]));
  const listening = ['listen', 'confirm'].includes(session.step);
  const paused = ['paused', 'guided'].includes(session.step);
  const done = session.step === 'complete';
  const variant = lastCheck?.variant && done ? lastCheck.variant : questionVariant(session);
  const alternate = variant !== 'initial';
  const saved = checkpointFor(learning, getTopic(session.topicId).id);
  const adaptedTeaching = session.assistance?.some((kind) => kind !== 'hint') || session.adapted;
  if (listening) states[0] = 'active';
  else {
    states[0] = 'completed';
    states[1] = 'completed';
    states[2] = done || alternate ? 'completed' : paused ? 'paused' : 'active';
    if (saved?.evaluated || lastCheck?.classification === 'uncertain' || session.evidence?.length || done) states[3] = 'completed';
    else if (alternate) states[3] = 'not-needed';
    if (adaptedTeaching || (done && lastCheck?.assistance.some((kind) => kind !== 'hint'))) states[4] = 'completed';
    else if (done || alternate) states[4] = 'not-needed';
    if (alternate) states[5] = done ? 'completed' : paused ? 'paused' : 'active';
    else if (done) states[5] = saved?.reassessed ? 'completed' : 'not-needed';
    if (done) {
      states[6] = 'completed';
    }
    if (saved) states[7] = stored ? 'completed' : 'attention';
    if (passport?.recommendation) states[8] = 'completed';
  }
  loop.forEach((item, index) => {
    item.dataset.stageState = states[index];
    item.toggleAttribute('data-visited', states[index] === 'completed');
    if (states[index] === 'active') item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  starterButton.hidden = !listening;
  tutorStage.textContent = session.revision ? revisionLabels[locale][session.revision.phase] : paused ? words[4] : labels.stages[session.step];
  const localized = [...labels.loopSteps, ...[0, 1, 2].map((i) => [words[5 + i], words[8 + i]])];
  loopLabels.forEach((item, index) => { item.textContent = localized[index][0]; });
  loopDescriptions.forEach((item, index) => { item.textContent = localized[index][1] + ' · ' + status[states[index]]; });
  const visualQuestion = session.revision?.task || variant;
  const visualTopic = ['initial', 'reassessment', 'transfer'].includes(visualQuestion) ? getTopic(session.topicId).id : null;
  drawVisual(visualTopic, visualQuestion === 'reassessment' ? 'adapt' : visualQuestion === 'transfer' ? 'transfer' : 'test', language);
}

function makeMessage(role, paragraphs) {
  const copy = lesson.languages[language];
  const entry = document.createElement('article');
  entry.className = `message message-${role}`;

  if (role === 'tutor') {
    const avatar = document.createElement('span');
    avatar.className = 'message-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = 'E';
    entry.append(avatar);
  }

  const body = document.createElement('div');
  body.className = 'message-body';
  const label = document.createElement('div');
  label.className = 'message-label';
  label.textContent = role === 'tutor' ? 'EduMate' : interfaceCopy(uiLanguage()).you;
  body.append(label);
  for (const text of paragraphs) {
    const paragraph = document.createElement('p');
    paragraph.lang = copy.htmlLang;
    paragraph.textContent = text;
    body.append(paragraph);
  }
  entry.append(body);
  return { entry, body };
}

function renderWelcome() {
  const copy = lesson.languages[language];
  const topic = getTopic(session.topicId);
  const topicCopy = topic.languages[language];
  const labels = interfaceCopy(language);
  const paragraphs = [labels.welcome(topicCopy.title), labels.invitation(topicCopy.title)];
  const { entry, body } = makeMessage('tutor', paragraphs);
  starterButton = document.createElement('button');
  starterButton.type = 'button';
  starterButton.className = 'starter-button';
  starterButton.lang = copy.htmlLang;
  starterButton.textContent = labels.starter(topicCopy.title);
  starterButton.hidden = !['listen', 'confirm'].includes(session.step);
  starterButton.addEventListener('click', () => {
    if (capture !== 'idle') return;
    input.focus();
    submit(labels.starter(topicCopy.title), { topic, fresh: true });
  });
  body.append(starterButton);
  if (welcomeMessage?.isConnected) welcomeMessage.replaceWith(entry);
  else transcript.append(entry);
  welcomeMessage = entry;
}

function addReply(paragraphs) {
  const { entry, body } = makeMessage('tutor', paragraphs);
  const copy = lesson.languages[language];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'replay-button';
  button.dataset.voiceLang = copy.voiceLang;
  button.dataset.idleLabel = interfaceCopy(uiLanguage()).readAloud;
  button.textContent = button.dataset.idleLabel;
  button.addEventListener('click', () => play(paragraphs, copy.voiceLang, button));
  body.append(button);
  transcript.append(entry);
  updateVoiceNote();
  if (navigation.current === 'tutor') play(paragraphs, copy.voiceLang, button);
}

function submit(rawText, { topic: pickedTopic, personal, recommendation, checkCommand, consumeDraft, fresh } = {}) {
  const text = rawText.trim().slice(0, input.maxLength);
  if (!text || capture !== 'idle') return;

  const follow = transcript.scrollHeight - transcript.clientHeight - transcript.scrollTop < 100 || !Number.isFinite(transcript.clientHeight);
  const oldTopic = session.topicId;
  if (consumeDraft) {
    if (review) handsFree.resumeAfterReview();
    input.value = '';
    draft = '';
    review = null;
  }
  micError = '';
  stopPlayback();
  playbackError = '';
  const instruction = pickedTopic || checkCommand ? null : languageInstruction(text);
  if (!pickedTopic && !checkCommand) {
    lastInput = detectInputLanguage(text) || lastInput;
    if (instruction?.persistent) {
      preference = instruction.language;
      saveSettings();
    }
    language = !instruction?.persistent && instruction?.language
      ? instruction.language : responseLanguage(preference, instruction?.persistent ? null : lastInput, language);
    updateLanguageControls();
  }
  const { entry } = makeMessage('student', [text]);
  const command = personal || (!checkCommand && personalizedCommand(text));
  const base = stored ? readLearning(storage, learning) : learning;
  let result = instruction?.persistent ? { session, paragraphs: [voiceCopy[language].languageChanged] }
    : pickedTopic ? beginLesson(pickedTopic, language)
      : command ? personalizedTurn(command, base, session, language, recommendation)
        : advanceLesson(session, text, language, checkCommand);
  if (result.started && (pickedTopic || oldTopic !== result.session.topicId) && !command && !fresh) {
    const topic = getTopic(result.session.topicId);
    const saved = checkpointFor(base, topic.id);
    if (saved && (saved.step !== 'complete' || saved.revision && saved.revision.phase !== 'done')) result = resumeLesson(topic, saved, language);
  }
  if (result.control === 'pause') handsFree.pause();
  if (result.control === 'stop') handsFree.stop();
  if (result.control === 'resume' && handsFree.state === 'paused') handsFree.start();
  session = result.session;
  if (result.started || result.resumed) lastCheck = null;
  if (oldTopic !== session.topicId) {
    transcript.replaceChildren();
    welcomeMessage = null;
  }
  if (result.assessment) lastCheck = { ...result.assessment,
    feedback: result.completed || result.assessment.classification === 'answer-request' ? null : result.paragraphs.slice(0, -1).join(' ') };
  if (session.revision?.phase === 'paused' || session.revision?.phase === 'done') handsFree.pause('revision');
  else if (!session.revision && ['paused', 'guided'].includes(session.step)) handsFree.pause();
  if (oldTopic !== session.topicId || instruction?.persistent) renderWelcome();
  clarification = Boolean(result.clarification);
  const route = result.route || (result.control === 'topics' ? 'explore' : pickedTopic ? 'tutor' : null);
  if (route) navigation.show(route);
  transcript.append(entry);
  addReply(result.paragraphs);
  while (transcript.children.length > 81) transcript.children[1].remove();
  if (follow) transcript.scrollTop = transcript.scrollHeight;

  const next = recordLearning(base, getTopic(session.topicId), result);
  learning = next;
  if (next !== base && stored) stored = saveLearning(storage, learning);
  updateProgress();
  updateTopicLibrary();
  restart.disabled = false;
  updateLoop();
  updateComposer();
}

function cancelListening() {
  if (capture === 'idle') return;
  recognition.cancel();
  const preview = capturedPreview;
  input.value = [draft, preview].filter(Boolean).join(' ').slice(0, input.maxLength);
  if (preview) review = { provisional: true };
  setCapture('idle');
}

function updateLanguageControls() {
  const copy = lesson.languages[language];
  const locale = uiLanguage();
  const labels = interfaceCopy(locale);
  localizeInterface(document, locale);
  document.title = 'EduMate Voice · ' + labels[navigation.current];
  transcript.setAttribute('aria-label', labels.transcriptName);
  replayCurrent.dataset.idleLabel = labels.replay;
  if (playing !== replayCurrent) replayCurrent.textContent = labels.replay;
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === preference));
  }
  input.placeholder = copy.placeholder;
  input.lang = copy.htmlLang;
}

function setLanguage() {
  updateLanguageControls();
  renderWelcome();
  updateComposer();
  updateVoiceNote();
  updateProgress();
  updateTopicLibrary();
  updateLoop();
}

composer.addEventListener('submit', (event) => {
  event.preventDefault();
  submit(input.value, { consumeDraft: true });
});
input.addEventListener('input', updateComposer);

function startCapture() {
  if (!recognition.available || playing || capture !== 'idle') return;
  draft = input.value;
  capturedPreview = '';
  input.value = '';
  micError = '';
  setCapture('starting');
  recognition.start(recognitionLanguage(recognitionSetting.value || 'auto', preference, lastInput), {
    onListen() { setCapture('listening'); },
    onProcessing() { setCapture('processing'); },
    onPreview({ finalText, interimText }) {
      capturedPreview = [finalText, interimText].filter(Boolean).join(' ');
      input.value = [draft, capturedPreview].filter(Boolean).join(' ').slice(0, input.maxLength);
    },
    onFinish({ text, provisional, error }) {
      if (text) {
        input.value = [draft, text].filter(Boolean).join(' ').slice(0, input.maxLength);
        review = { provisional: provisional || Boolean(draft) };
      } else {
        input.value = draft;
        micError = error || 'start-failed';
        if ((error === 'no-speech' || error === 'no-match') && !draft.trim() && handsFree.retrySilence()) {
          setCapture('idle');
          return;
        }
      }
      setCapture('idle');
      if (handsFree.state === 'active') {
        if (text) handsFree.noteSpeech();
        const canSubmit = text && !provisional && !draft.trim()
          && (personalizedCommand(text) || languageInstruction(text)?.persistent || !advanceLesson(session, text, language).reviewRecommended);
        if (canSubmit) {
          submit(input.value, { consumeDraft: true });
          return;
        }
        handsFree.pause(text ? 'review' : (error === 'no-speech' || error === 'no-match') ? 'silence' : 'microphone');
      }
      if (document.activeElement === document.body || document.activeElement === microphone) {
        if (text) sendButton.focus();
        else microphone.focus();
      }
    },
  });
}

microphone.addEventListener('click', () => {
  if (!recognition.available || playing || capture === 'processing') return;
  if (capture !== 'idle') {
    recognition.stop();
    return;
  }

  startCapture();
});

handsToggle.addEventListener('click', () => {
  if (handsFree.state === 'active') {
    handsFree.pause();
    cancelListening();
  } else {
    if (input.value.trim()) { input.focus(); return; }
    handsFree.start();
  }
});

function stopHandsFree() {
  handsFree.stop();
  cancelListening();
  stopPlayback();
  updateComposer();
}

handsStop.addEventListener('click', stopHandsFree);
pauseTutorAudio.addEventListener('click', () => {
  speaker.togglePause();
  updateComposer();
});
stopTutorAudio.addEventListener('click', () => {
  handsFree.pause('audio');
  stopPlayback();
  updateComposer();
  microphone.focus();
});
replayCurrent.addEventListener('click', () => {
  const topic = getTopic(session.topicId);
  const copy = topic.languages[language];
  if (session.revision) {
    play(describeRevision(topic, session.revision, language), copy.voiceLang, replayCurrent);
    return;
  }
  const retaught = session.adapted || session.assistance?.some((kind) => ['explanation', 'worked-example'].includes(kind));
  play([retaught ? copy.alternative : copy.introduction], copy.voiceLang, replayCurrent);
});
document.addEventListener?.('visibilitychange', () => {
  if (!document.hidden) return;
  handsFree.pause('hidden');
  cancelListening();
  stopPlayback();
  updateComposer();
});
window.addEventListener?.('pagehide', stopHandsFree);

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    if (preference === button.dataset.language) return;
    handsFree.pause('settings');
    cancelListening();
    stopPlayback();
    playbackError = '';
    micError = '';
    preference = button.dataset.language;
    language = responseLanguage(preference, lastInput, language);
    saveSettings();
    setLanguage();
  });
}

recognitionSetting.addEventListener('change', () => {
  handsFree.pause('settings');
  cancelListening();
  saveSettings();
});
playbackSpeed.addEventListener('change', saveSettings);

function resetTutor(topic) {
  lastCheck = null;
  handsFree.stop();
  cancelListening();
  stopPlayback();
  playbackError = '';
  micError = '';
  review = null;
  clarification = false;
  input.value = '';
  draft = '';
  session = createSession(topic);
  transcript.replaceChildren();
  renderWelcome();
  updateLoop();
  updateTopicLibrary();
  updateVoiceNote();
  updateComposer();
  restart.disabled = true;
}

restart.addEventListener('click', () => {
  resetTutor(getTopic(session.topicId));
  input.focus();
});

function openVoice() {
  navigation.show('tutor', { focus: false });
  if (recognition.available && !playing && capture === 'idle') {
    microphone.focus();
    startCapture();
  } else if (!recognition.available) input.focus();
}

document.querySelector('#brand-home').addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigation.show('home');
});
document.querySelector('#skip-to-content').addEventListener('click', (event) => {
  event.preventDefault();
  document.querySelector('#main-content').focus();
});
document.querySelector('#start-voice').addEventListener('click', openVoice);
document.querySelector('#ask-passport').addEventListener('click', openVoice);
document.querySelector('#home-explore').addEventListener('click', () => navigation.show('explore'));
document.querySelector('#home-passport').addEventListener('click', () => navigation.show('passport'));
document.querySelector('#home-continue').addEventListener('click', () => submit('Continue my previous lesson', { personal: 'continue' }));
for (const buttonId of ['home-revision', 'passport-revision']) {
  document.querySelector('#' + buttonId).addEventListener('click', () => submit('Start a revision session', { personal: 'revision' }));
}

const openSettings = document.querySelector('#open-settings');
const resetOpen = document.querySelector('#reset-open');
const resetCancel = document.querySelector('#reset-cancel');
function hideReset() { resetBox.hidden = true; }

openSettings.addEventListener('click', () => {
  handsFree.pause('settings');
  cancelListening();
  stopPlayback();
  updateComposer();
  resetStatus.textContent = '';
  settingsDialog.showModal();
});
settingsDialog.addEventListener('close', () => {
  hideReset();
  if (document.activeElement === document.body || settingsDialog.contains?.(document.activeElement)) openSettings.focus();
});
settingsHands.addEventListener('click', () => {
  settingsDialog.close();
  navigation.show('tutor');
  if (input.value.trim()) { input.focus(); return; }
  handsFree.start();
});
resetOpen.addEventListener('click', () => {
  resetBox.hidden = false;
  resetCancel.focus();
});
resetCancel.addEventListener('click', () => {
  hideReset();
  resetOpen.focus();
});
document.querySelector('#reset-confirm').addEventListener('click', () => {
  if (resetBox.hidden || !settingsDialog.open) return;
  const outcome = resetLearning(storage, true);
  learning = outcome.model;
  stored = outcome.stored;
  resetTutor(defaultTopic);
  updateProgress();
  updateTopicLibrary();
  hideReset();
  const labels = interfaceCopy(uiLanguage());
  resetStatus.textContent = stored ? labels.cleared : labels.failedReset;
  resetOpen.focus();
});

speaker.onVoicesChange(() => {
  updateVoiceNote();
  updateComposer();
});
window.addEventListener?.('storage', (event) => {
  if (stored && (event.key === learningStorageKey || event.key === null)) {
    learning = readLearning(storage);
    updateProgress();
    updateTopicLibrary();
  }
});
buildLibrary();
setLanguage();
updateLoop();
