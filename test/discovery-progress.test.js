import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, createSession } from '../public/js/engine.js';
import { learningStorageKey, readLearning, recordLearning, saveLearning } from '../public/js/progress.js';
import { getTopic } from '../public/js/topics.js';
import { isScored } from '../public/js/check.js';

test('selects spoken topics and handles uncertainty or an unsupported request without grading', () => {
  const samples = {
    'How do plants make food?': 'photosynthesis',
    'Explain photosynthesis.': 'photosynthesis',
    'मुझे प्रकाश संश्लेषण समझाओ।': 'photosynthesis',
    'Photosynthesis simple Hindi mein samjhao.': 'photosynthesis',
    'I want to learn quadratic equations.': 'quadratic-equations',
    'Explain Newton’s First Law.': 'newtons-first-law',
  };
  for (const [input, expected] of Object.entries(samples)) {
    assert.equal(advanceLesson(createSession(), input, 'en').session.topicId, expected);
  }
  const active = advanceLesson(createSession(), 'Ohm’s Law', 'en').session;
  const ambiguous = advanceLesson(active, 'Explain photosynthesis and quadratic equations', 'en');
  assert.equal(ambiguous.session, active);
  assert.equal(ambiguous.clarification, true);
  assert.equal(ambiguous.assessment, undefined);
  const scope = advanceLesson(active, 'Explain flight dynamics', 'en');
  assert.equal(scope.session, active);
  assert.match(scope.paragraphs[0], /15 lessons/u);
  assert.equal(scope.assessment.classification, 'unrelated');
  assert.equal(isScored(scope.assessment), false);
  const changed = advanceLesson(active, 'I want to learn quadratic equations', 'en');
  assert.equal(changed.session.topicId, 'quadratic-equations');
  assert.equal(changed.assessment, undefined);
  const thirdLaw = advanceLesson(changed.session, 'न्यूटन की तीसरी', 'hi');
  assert.equal(thirdLaw.session.topicId, undefined);
  assert.equal(thirdLaw.paragraphs[1], getTopic('newtons-third-law').languages.hi.question);
  const short = advanceLesson(createSession(), 'Photosynthesis simple Hindi mein samjhao', 'hi');
  assert.equal(short.paragraphs[0], getTopic('photosynthesis').languages.hi.simpler);
  const repeated = advanceLesson(short.session, 'Repeat photosynthesis', 'en');
  assert.deepEqual(repeated.session, { ...short.session, assistance: ['explanation'] });
  assert.equal(repeated.help, 'repeat');
});

test('migrates v1 completions and saves structured progress without transcripts', () => {
  const values = new Map([['edumate-voice.progress.v1', '["newtons-third-law"]']]);
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  const topic = getTopic('photosynthesis');
  const active = advanceLesson(createSession(), 'photosynthesis', 'en').session;
  let model = readLearning(storage);
  assert.deepEqual(model.completed, ['newtons-third-law']);
  const unclear = advanceLesson(active, 'Hmm', 'en');
  assert.equal(recordLearning(model, topic, unclear), model);
  model = recordLearning(model, topic, advanceLesson(active, 'hint', 'en'));
  const partial = advanceLesson(active, 'water', 'en');
  model = recordLearning(model, topic, partial);
  const wrong = advanceLesson(partial.session, 'The roots get food from the soil.', 'en');
  model = recordLearning(model, topic, wrong);
  const correct = advanceLesson(wrong.session, 'It uses carbon dioxide and water to make sugar.', 'en');
  model = recordLearning(model, topic, correct);
  assert.equal(saveLearning(storage, model), true);

  const saved = readLearning(storage);
  const entry = saved.lessons.photosynthesis;
  assert.deepEqual(saved.completed, ['newtons-third-law', 'photosynthesis']);
  assert.equal(entry.hintsRequested, 1);
  assert.deepEqual(entry.attempts.map(({ status }) => status), ['partial', 'incorrect', 'correct']);
  assert.deepEqual(entry.attempts[0].correct, ['water']);
  assert.deepEqual(entry.attempts[1].incorrect, ['makes-sugar']);
  assert.equal(entry.attempts[1].misconception, 'food-from-soil');
  assert.equal(entry.attempts[2].stage, 'reassessment');
  assert.ok(entry.revision.hi);
  assert.doesNotMatch(values.get(learningStorageKey), /The roots get food/u);
  assert.equal(recordLearning(saved, topic, correct).completed.length, 2);
});

test('blocked progress storage leaves the learning model usable in memory', () => {
  const blocked = { getItem() { throw Error('Blocked'); }, setItem() { throw Error('Blocked'); } };
  const topic = getTopic('photosynthesis');
  const { session } = advanceLesson(createSession(), 'photosynthesis', 'en');
  const data = recordLearning(readLearning(blocked), topic, advanceLesson(session, 'hint', 'en'));
  assert.equal(saveLearning(blocked, data), false);
  assert.equal(data.lessons.photosynthesis.hintsRequested, 1);
});
