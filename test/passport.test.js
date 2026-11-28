import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { buildPassport, topicRevision } from '../public/js/passport.js';
import { emptyLearning, learningStorageKey, readLearning, recordLearning, resetLearning, saveLearning } from '../public/js/progress.js';
import { defaultTopic, getTopic } from '../public/js/topics.js';

test('empty passport has real subject denominators and no calculated history', () => {
  const passport = buildPassport(emptyLearning());
  assert.equal(passport.completed, 0);
  assert.equal(passport.total, 15);
  assert.deepEqual(passport.subjects, {
    physics: { complete: 0, total: 5 }, chemistry: { complete: 0, total: 3 },
    biology: { complete: 0, total: 4 }, math: { complete: 0, total: 3 },
  });
  assert.equal(passport.first.rate, null);
  assert.equal(passport.recommendation, null);
});

test('an actual wrong answer records a misconception and a successful reassessment resolves it', () => {
  const topic = defaultTopic;
  const start = beginLesson(topic, 'en');
  let data = recordLearning(emptyLearning(), topic, start, 1);
  const wrong = advanceLesson(start.session, 'The heavier skater pushes harder.', 'en');
  data = recordLearning(data, topic, wrong, 2);
  const unclear = advanceLesson(wrong.session, 'Maybe?', 'en');
  assert.equal(recordLearning(data, topic, unclear, 3), data);
  const needsReview = buildPassport(data);
  assert.equal(needsReview.lastLesson.step, 'adapt');
  assert.equal(needsReview.misconceptions[0].resolved, false);
  assert.equal(needsReview.concepts[0].id, 'equal-force');
  assert.equal(needsReview.recommendation.reason, 'unresolved');
  assert.match(topicRevision(topic, 'en', needsReview.recommendation.misconception), /heavier skater/u);

  const right = advanceLesson(wrong.session, 'Both forces are equal and opposite.', 'en');
  data = recordLearning(data, topic, right, 4);
  const passport = buildPassport(data);
  assert.equal(passport.subjects.physics.complete, 1);
  assert.equal(passport.first.rate, 0);
  assert.deepEqual(passport.reassessments, { correct: 1, incorrect: 0, partial: 0, passed: 1 });
  assert.equal(passport.misconceptions[0].resolved, true);
  assert.deepEqual(passport.concepts, []);
  assert.equal(passport.recommendation.reason, 'reinforce');
  assert.equal(passport.recent[0].type, 'completed');

  const retry = advanceLesson(beginLesson(topic, 'en').session, 'The heavier skater pushes harder.', 'en');
  const reopened = buildPassport(recordLearning(data, topic, retry, 5));
  assert.equal(reopened.misconceptions[0].times, 2);
  assert.equal(reopened.misconceptions[0].resolved, false);
});

test('legacy attempts inform metrics without manufacturing dates or an active lesson', () => {
  const values = new Map([
    ['edumate-voice.progress.v1', '["newtons-third-law"]'],
    [learningStorageKey, JSON.stringify({ version: 2, completed: [], lessons: {
      photosynthesis: { attempts: [{ stage: 'initial', status: 'correct', correct: [], incorrect: [] }] },
    } })],
  ]);
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
  const migrated = readLearning(storage);
  const passport = buildPassport(migrated);
  assert.equal(passport.completed, 1);
  assert.equal(passport.first.rate, 100);
  assert.deepEqual(passport.recent, []);
  assert.equal(passport.lastLesson, null);
  assert.equal(resetLearning(storage, false), null);
  assert.deepEqual(readLearning(storage).completed, ['newtons-third-law']);
  assert.equal(resetLearning(storage, true).stored, true);
  assert.equal(buildPassport(readLearning(storage)).completed, 0);
});

test('reassessment evidence can resolve one misconception while identifying a different one', () => {
  const topic = defaultTopic;
  const start = beginLesson(topic, 'en');
  const first = advanceLesson(start.session, 'The heavier skater pushes harder.', 'en');
  const next = advanceLesson(first.session, 'Equal force but in the same direction.', 'en');
  const initial = recordLearning(emptyLearning(), topic, first, 1);
  const passport = buildPassport(recordLearning(initial, topic, next, 2));
  assert.equal(passport.misconceptions.find(({ id }) => id === 'heavier').resolved, true);
  assert.equal(passport.misconceptions.find(({ id }) => id === 'direction').resolved, false);
  assert.equal(passport.recommendation.misconception, 'direction');
  assert.equal(passport.completed, 0);
});

test('checkpoints persist the assessment phase without persisting student text', () => {
  const topic = getTopic('photosynthesis');
  const wrong = advanceLesson(beginLesson(topic, 'en').session, 'The roots get food from the soil.', 'en');
  let raw;
  const storage = { getItem: (key) => key === learningStorageKey ? raw : null, setItem: (key, value) => { raw = value; } };
  const data = recordLearning(emptyLearning(), topic, wrong, 100);
  saveLearning(storage, data);
  assert.equal(readLearning(storage).lastLesson.step, 'adapt');
  assert.equal(readLearning(storage).lastLesson.topicId, 'photosynthesis');
  assert.doesNotMatch(raw, /roots get food/u);
});
