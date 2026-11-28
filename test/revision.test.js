import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson, createSession } from '../public/js/engine.js';
import { questionVariant } from '../public/js/coaching.js';
import { modelAnswer } from '../public/js/model-answers.js';
import { buildPassport } from '../public/js/passport.js';
import { personalizedCommand, personalizedTurn, resumeLesson } from '../public/js/personalization.js';
import { emptyLearning, learningStorageKey, readLearning, recordLearning } from '../public/js/progress.js';
import { getTopic, topics } from '../public/js/topics.js';

const rawStore = (history) => ({ getItem: (key) => key === learningStorageKey ? JSON.stringify(history) : null });

test('the reported Gravitation conversation continues into a separate drag revision', () => {
  const topic = getTopic('gravitation');
  const taught = advanceLesson(createSession(), 'Gravitation.', 'en');
  const completed = advanceLesson(taught.session, 'They fall in downward acceleration and they may Falls with same acceleration if a resistance is negligible.', 'en');
  assert.equal(completed.completed, topic.id);
  assert.equal(completed.paragraphs.at(-1), 'Compare which forces act on a flat page and a crumpled page falling through air.');
  const help = advanceLesson(completed.session, 'I don’t know.', 'en');
  assert.match(help.paragraphs[0], /Gravity pulls both pages downward and air resistance pushes upward/u);
  assert.match(help.paragraphs[0], /flat page generally has greater drag/u);
  assert.equal(help.assessment, undefined);
  assert.equal(help.session.revision.phase, 'active');

  const paused = advanceLesson(help.session, 'Skip this.', 'en');
  let history = [taught, completed, paused].reduce((data, result) => recordLearning(data, topic, result), emptyLearning());
  assert.equal(history.lastLesson.revision.phase, 'paused');
  const saved = readLearning(rawStore(history));
  const resumed = personalizedTurn('continue', saved, createSession(), 'en');
  assert.equal(resumed.session.revision.phase, 'active');
  assert.equal(resumed.paragraphs.at(-1), completed.paragraphs.at(-1));
  const reviewed = advanceLesson(resumed.session, 'Gravity pulls both down and air resistance pushes up. The flat paper has more drag at the same speed.', 'en');
  assert.equal(reviewed.session.revision.phase, 'done');
  assert.equal(reviewed.completed, undefined);
  history = recordLearning(history, topic, reviewed);
  assert.equal(history.lessons[topic.id].attempts.length, 1);
  assert.equal(buildPassport(history).completed, 1);
  assert.equal(buildPassport(history).topicStates[topic.id].revision, 'done');
  assert.doesNotMatch(JSON.stringify(history), /The flat paper has more drag/u);
});

test('all 15 topics open a localized revision, support help and allow a separate answer', () => {
  for (const topic of topics) for (const language of ['en', 'hi', 'hinglish']) {
    const completion = advanceLesson(beginLesson(topic, language).session, modelAnswer(topic.id, 'initial', language), language);
    assert.equal(completion.completed, topic.id, topic.id + '/' + language);
    let current = completion.session;
    for (const command of ['repeat-question', 'hint', 'example', 'dont-know', 'clarify']) {
      const reply = advanceLesson(current, command, language, command);
      assert.ok(reply.paragraphs.every((paragraph) => typeof paragraph === 'string' && paragraph.length > 0));
      assert.equal(reply.assessment, undefined);
      assert.equal(reply.session.revision.phase, 'active');
      current = reply.session;
    }
    const alternate = advanceLesson(current, 'Try another question', language, 'another');
    const reviewed = advanceLesson(alternate.session, modelAnswer(topic.id, alternate.session.revision.task, language), language);
    assert.equal(reviewed.session.revision.phase, 'done', topic.id + '/' + language);
    assert.equal(reviewed.completed, undefined);
  }
});

test('a revision recommendation can return to the saved assessment without changing its evidence', () => {
  const topic = getTopic('photosynthesis');
  const taught = beginLesson(topic, 'en');
  const wrong = advanceLesson(taught.session, 'Food comes from the soil.', 'en');
  const partial = advanceLesson(wrong.session, 'Water.', 'en');
  const history = [taught, wrong, partial].reduce((data, result) => recordLearning(data, topic, result), emptyLearning());
  const revision = personalizedTurn('revision', history, partial.session, 'en');
  assert.equal(revision.session.revision.phase, 'active');
  const revise = advanceLesson(revision.session, 'Plants make glucose from water and carbon dioxide.', 'en');
  assert.equal(revise.assessment, undefined);
  assert.equal(buildPassport(recordLearning(history, topic, revise)).misconceptions[0].resolved, false);
  const returned = advanceLesson(revise.session, 'Resume understanding check.', 'en');
  assert.equal(returned.session.revision, undefined);
  assert.deepEqual(returned.session.evidence, ['water']);
  assert.equal(questionVariant(returned.session), 'reassessment');
});

test('a bounded seeded transition walk keeps questions, progress and revision coherent', () => {
  let seed = 0x31ac9b72;
  function next(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % limit;
  }
  const controls = ['Hello', 'Thank you', 'ठीक है', 'Yes', 'No', 'Why?', 'I didn’t understand', 'Give me a hint',
    'Show correct answer', 'Repeat question', 'Try another question', 'Skip this', 'Continue', 'Continue learning',
    'Stop', 'Open Learning Passport', 'What should I revise next?', 'Go home', 'Start revision', 'Resume assessment',
    'Explain black holes', 'Maybe?', ''];

  for (const language of ['en', 'hi', 'hinglish']) for (const topic of topics) {
    let session = createSession(topic);
    let history = emptyLearning();
    for (let turn = 0; turn < 36; turn++) {
      const active = getTopic(session.topicId);
      const option = next(controls.length + 6);
      const input = option < controls.length ? controls[option]
        : option === controls.length ? topics[next(topics.length)].aliases[0]
          : modelAnswer(active.id, questionVariant(session), language);
      const before = session;
      const command = personalizedCommand(input);
      const result = command ? personalizedTurn(command, history, session, language) : advanceLesson(session, input, language);
      const label = JSON.stringify({ language, topic: topic.id, turn, input, step: before.step, revision: before.revision });
      assert.ok(result.paragraphs.every((paragraph) => typeof paragraph === 'string' && paragraph.length > 0), label);
      if (input) assert.ok(result.paragraphs.length > 0, label);
      if (command || before.revision) assert.equal(result.completed, undefined, label);
      if (result.completed) assert.equal(result.session.revision?.phase, 'active', label);
      history = recordLearning(history, getTopic(result.session.topicId), result, turn + 1);
      assert.equal(history.completed.length, new Set(history.completed).size, label);
      session = result.session;
      if (next(9) === 0 && history.lastLesson) {
        history = readLearning(rawStore(history));
        session = resumeLesson(getTopic(history.lastLesson.topicId), history.lastLesson, language).session;
      }
    }
  }
});
