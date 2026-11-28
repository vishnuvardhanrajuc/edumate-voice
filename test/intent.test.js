import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, createSession } from '../public/js/engine.js';
import { detectTopicIntent, normalizeText } from '../public/js/intent.js';
import { lesson } from '../public/js/lesson.js';

test('normalizes Unicode forms, mixed scripts, punctuation and Romanized Hindi', () => {
  assert.equal(normalizeText('  ＮＥＷＴＯＮ’s  ३rd—LĀW  '), 'newton s 3rd law');
  assert.equal(normalizeText('न्यू\u200dटन की तीसरी।'), 'न्यूटन की तीसरी');
  assert.equal(normalizeText('ज़्यादा बल'), normalizeText('ज़्यादा बल'));
  assert.notEqual(normalizeText('दिशा'), normalizeText('दशा'));
});

test('teaches from complete, mixed-script, synonymous and recognizable partial requests', () => {
  const requests = [
    'न्यूटन की तीसरी',
    'न्यूटन का तीसरा नियम समझाओ',
    'Newton third law',
    'Newton ka teesra law',
    'Action reaction samjhao',
    'क्रिया और प्रतिक्रिया समझाओ',
    'ऐक्शन रिएकशन क्या है',
    'Kriya aur pratikriya batao',
    'न्युटन की ३री',
    'गति का तृतीय नियम',
    'न्यूटन ke third लॉ',
    'What is Newton’s 3rd law of motion?',
    'Explain Newton’s third law in 2 sentences',
  ];
  for (const request of requests) {
    assert.equal(detectTopicIntent(request), 'teach', request);
    assert.equal(advanceLesson(createSession(), request, 'hi').session.step, 'test', request);
  }
});

test('requires confirmation for partial clues or a single fuzzy match next to a reliable cue', () => {
  for (const request of ['Newton', 'न्यूटन का', 'तीसरी', 'newtn third', 'newotn third', 'action reacton',
    'the thrid law', 'Newton 3 examples', 'Newton ki teesri kitab']) {
    assert.equal(detectTopicIntent(request), 'clarify', request);
    const result = advanceLesson(createSession(), request, 'hi');
    assert.equal(result.session.step, 'confirm', request);
    assert.deepEqual(result.paragraphs, [lesson.languages.hi.confirmTopic], request);
    assert.equal(result.clarification, true);
  }
});

test('does not guess from unrelated text, another law, or conflicting law references', () => {
  for (const request of ['action movie', 'law school', 'new town', 'third place', 'Newton’s first law',
    'न्यूटन का दूसरा नियम', 'Not Newton’s third law', 'plants samjhao', 'start a different topic',
    'action at school becomes a fraction', 'fourth law', 'third law of thermodynamics', 'Kepler’s third law']) {
    assert.equal(detectTopicIntent(request), 'off-topic', request);
  }
  assert.equal(detectTopicIntent('Compare Newton’s first and third laws'), 'clarify');
  assert.equal(detectTopicIntent('Compare the first and third laws of Newton'), 'clarify');
  const generic = advanceLesson(createSession(), 'समझाओ', 'hi');
  assert.deepEqual(generic.paragraphs, [lesson.languages.hi.askTopic]);
  assert.equal(generic.session.step, 'listen');
});

test('accepts short multilingual confirmations only after asking a targeted question', () => {
  for (const [language, answer] of [['hi', 'हाँ'], ['en', 'Yes, please'], ['hinglish', 'Haan']]) {
    assert.equal(advanceLesson(createSession(), answer, language).session.step, 'listen');
    const pending = advanceLesson(createSession(), 'Newton', language).session;
    assert.equal(advanceLesson(pending, answer, language).session.step, 'test');
    const declined = advanceLesson(pending, 'नहीं', language);
    assert.equal(declined.session.step, 'listen');
    assert.deepEqual(declined.paragraphs, [lesson.languages[language].askTopic]);
    assert.equal(advanceLesson(pending, 'Newton ka teesra law', language).session.step, 'test');
  }
});

test('explains again in context and keeps the current assessment and evidence', () => {
  const copy = lesson.languages.hi;
  const { session } = advanceLesson(createSession(), copy.starter, 'hi');
  const partial = advanceLesson(session, 'बराबर', 'hi');
  const repeated = advanceLesson(partial.session, 'फिर से समझाओ', 'hi');
  assert.deepEqual(repeated.session, { ...partial.session, assistance: ['explanation'] });
  assert.deepEqual(repeated.paragraphs, [copy.introduction, copy.missingDirection]);
  const adapted = advanceLesson(session, 'ज़्यादा बल', 'hi');
  const adaptedRepeat = advanceLesson(adapted.session, 'Action reaction samjhao', 'hi');
  assert.deepEqual(adaptedRepeat.session, { ...adapted.session, assistance: ['reteaching', 'explanation'] });
  assert.deepEqual(adaptedRepeat.paragraphs, [copy.alternative, copy.reassess]);
  assert.deepEqual(advanceLesson(adapted.session, 'Newton third law', 'hi').paragraphs, adaptedRepeat.paragraphs);
  assert.deepEqual(advanceLesson(adapted.session, 'Repeat Newton third law', 'hi').paragraphs, adaptedRepeat.paragraphs);
  assert.equal(advanceLesson(adapted.session, 'Action and reaction are equal and opposite.', 'hi').session.step, 'complete');
});
