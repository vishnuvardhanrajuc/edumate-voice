import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { getTopic, topics } from '../public/js/topics.js';
import { modelAnswer } from '../public/js/model-answers.js';
import { isScored } from '../public/js/check.js';
import { buildPassport } from '../public/js/passport.js';
import { emptyLearning, learningStorageKey, readLearning, recordLearning } from '../public/js/progress.js';

const start = (id) => beginLesson(getTopic(id), 'en').session;
const reply = (session, text) => advanceLesson(session, text, 'en');

test('a correct term in the wrong process role supplies contrary evidence', () => {
  const photosynthesis = reply(start('photosynthesis'), 'Glucose and water go in. Carbon dioxide is the food it produces.');
  assert.equal(photosynthesis.completed, undefined);
  assert.ok(photosynthesis.assessment.incorrect.includes('makes-sugar'));
  const breathing = reply(start('human-respiration'), 'Oxygen and glucose come out. The cell uses up energy.');
  assert.equal(breathing.completed, undefined);
  assert.ok(breathing.assessment.incorrect.includes('uses-oxygen'));
});

test('a later denial can contradict a previous term without turning help into scored evidence', () => {
  const first = reply(start('chemical-reactions'), 'Gas is released.');
  const help = reply(first.session, 'Should I describe the sign or explain what happened?');
  assert.equal(help.assessment.classification, 'clarification-request');
  assert.deepEqual(help.session.evidence, ['gas-evidence']);
  const denial = reply(help.session, 'A reaction never creates a new substance.');
  assert.equal(denial.completed, undefined);
  assert.ok(denial.assessment.incorrect.includes('new-substance'));
});

test('short replies bind to the focused quantity and increase alone does not show doubling', () => {
  const session = start('ohms-law');
  assert.equal(reply(session, 'The current increases and resistance is constant.').completed, undefined);
  const current = reply(session, 'Twice the amperage.');
  assert.equal(current.assessment.classification, 'partial');
  assert.equal(reply(current.session, 'Unchanged.').completed, 'ohms-law');
});

test('signed counts and arithmetic operators retain their meaning', () => {
  for (const [id, phrase] of [
    ['newtons-second-law', 'Half the acceleration because a = F × m.'],
    ['atomic-structure', 'Minus eight electrons. The number of protons tells you the element.'],
    ['atomic-structure', 'Not 8 electrons. The proton count tells you the element.'],
    ['pythagorean-theorem', 'Five metres. Nine plus sixteen equals twenty-seven.'],
    ['quadratic-equations', 'x = ±2 or ±3.'],
  ]) assert.equal(reply(start(id), phrase).completed, undefined, phrase);
});

test('a fresh positive clause survives a prior negated wrong role', () => {
  const result = reply(start('human-respiration'), 'Cells don’t produce oxygen; they use oxygen and blood sugar and get ATP.');
  assert.equal(result.completed, 'human-respiration');
});

test('each rubric holds conflicting claims on the same question without credit', () => {
  const opposingClaims = [
    'It stops by itself.', 'Acceleration is unchanged.', 'Both point left.', 'The heavier object falls faster.',
    'Current stays the same.', 'It is basic.', 'No new substance forms.', 'It has nine electrons.',
    'Glucose is never made.', 'The cell does not use oxygen.', 'The membrane lets everything through.',
    'The plant is short.', 'x is 11.', '2 is not a root.', 'The hypotenuse is 8 metres.',
  ];
  assert.equal(opposingClaims.length, topics.length);
  for (const [index, topic] of topics.entries()) {
    const initial = start(topic.id);
    const model = modelAnswer(topic.id, 'initial', 'en');
    const result = reply(initial, model + '. ' + opposingClaims[index]);
    assert.equal(result.assessment.classification, 'contradictory', topic.id);
    assert.equal(result.assessment.misconception, null, topic.id);
    assert.equal(result.completed, undefined, topic.id);
    assert.equal(result.session.step, initial.step, topic.id);
    assert.equal(result.assessment.nextAction, 'clarify', topic.id);
    assert.equal(result.session.disputed.length > 0, true, topic.id);
    assert.equal(isScored(result.assessment), false, topic.id);
  }
});

test('coordinated and resumed quantity claims are scoped to their subject', () => {
  for (const phrase of [
    'Acceleration halves and still stays constant. Use force divided by mass.',
    'Acceleration is half. It is unchanged. Acceleration is force divided by mass.',
  ]) {
    const result = reply(start('newtons-second-law'), phrase);
    assert.equal(result.assessment.classification, 'contradictory', phrase);
    assert.deepEqual(result.session.disputed, ['greater-mass-less-acceleration']);
    assert.match(result.paragraphs.at(-1), /more or less/u);
  }
  const valid = reply(start('newtons-second-law'), 'Acceleration halves while force stays constant. Divide the force by the mass.');
  assert.equal(valid.completed, 'newtons-second-law');
});

test('Hindi and Hinglish contradictions take the same unscored path', () => {
  const samples = [
    ['newtons-second-law', 'hi', 'त्वरण आधा होगा और अपरिवर्तित रहेगा। बल को द्रव्यमान से भाग देते हैं।'],
    ['photosynthesis', 'hinglish', 'Leaf CO2 aur paani se glucose banata hai, lekin glucose banta hi nahi.'],
  ];
  for (const [id, language, response] of samples) {
    const { session } = beginLesson(getTopic(id), language);
    const result = advanceLesson(session, response, language);
    assert.equal(result.assessment.classification, 'contradictory', id);
    assert.equal(result.completed, undefined, id);
    assert.equal(result.paragraphs.length, 2, id);
    assert.equal(isScored(result.assessment), false, id);
  }
});

test('a mixed answer cannot resolve an old misconception or pass after a reload with partial credit', () => {
  const topic = getTopic('photosynthesis');
  const begin = beginLesson(topic, 'en');
  const wrong = reply(begin.session, 'Plants get food from the soil.');
  const conflict = reply(wrong.session, 'Plants use water and carbon dioxide to make sugar. Water is not consumed.');
  assert.equal(conflict.assessment.classification, 'contradictory');
  assert.equal(conflict.session.step, 'adapt');
  assert.deepEqual(conflict.session.evidence, []);
  assert.match(conflict.paragraphs.at(-1), /liquid/u);

  const before = recordLearning(recordLearning(emptyLearning(), topic, begin, 1), topic, wrong, 2);
  const stored = recordLearning(before, topic, conflict, 3);
  assert.equal(stored.lessons[topic.id].attempts.length, before.lessons[topic.id].attempts.length);
  assert.equal(buildPassport(stored).misconceptions[0].resolved, false);
  const raw = JSON.stringify(stored);
  assert.doesNotMatch(raw, /Water is not consumed/u);
  const reloaded = readLearning({ getItem: (key) => key === learningStorageKey ? raw : null });
  assert.deepEqual(reloaded.lastLesson.disputed, ['water']);
  const answer = reply(reloaded.lastLesson, 'Water.');
  assert.equal(answer.completed, undefined);
  const resolution = reply(answer.session, 'Carbon dioxide and water form glucose.');
  assert.equal(resolution.completed, topic.id);
  assert.equal(buildPassport(recordLearning(reloaded, topic, resolution, 4)).misconceptions[0].resolved, true);
});

test('legacy reassessments flagged as conflicting cannot resolve an earlier misconception', () => {
  const topic = getTopic('newtons-third-law');
  const wrong = reply(start(topic.id), 'The heavier skater pushes harder.');
  const data = recordLearning(emptyLearning(), topic, wrong, 1);
  data.lessons[topic.id].attempts.push({
    at: 2, stage: 'reassessment', status: 'incorrect', demonstrated: ['equal-force'],
    incorrect: ['opposite-directions'], conflicts: ['opposite-directions'],
  });
  assert.equal(buildPassport(data).misconceptions[0].resolved, false);
});

test('an unverified competing assertion withholds credit and asks a focused question', () => {
  const topic = getTopic('newtons-third-law');
  const wrong = reply(start(topic.id), 'The heavier skater pushes harder.');
  const unclear = reply(wrong.session, 'Both forces are equal and opposite. The pushes also line up at the same end of the wall.');
  assert.equal(unclear.assessment.classification, 'uncertain');
  assert.equal(isScored(unclear.assessment), false);
  assert.equal(unclear.completed, undefined);
  assert.equal(unclear.session.step, 'adapt');
  assert.match(unclear.paragraphs.at(-1), /push is stronger/u);
  const before = recordLearning(emptyLearning(), topic, wrong, 1);
  const after = recordLearning(before, topic, unclear, 2);
  assert.equal(after.lessons[topic.id].attempts.length, 1);
  assert.equal(buildPassport(after).misconceptions[0].resolved, false);

  const clear = reply(unclear.session, 'The pushes are equal, but they point in opposite directions.');
  assert.equal(clear.completed, topic.id);
});

test('a valid coordinated clause cannot vouch for an unverified assertion next to it', () => {
  const session = start('newtons-first-law');
  const reported = reply(session, 'At zero net force it moves straight. The ball also changes its direction every few seconds, and an unbalanced force can turn it.');
  assert.equal(reported.completed, undefined);
  assert.equal(isScored(reported.assessment), false);
  assert.equal(reported.session.step, session.step);
  assert.match(reported.paragraphs.at(-1), /velocity/u);
  assert.equal(reply(session, 'It keeps the same velocity, and an unbalanced force can turn it.').completed, 'newtons-first-law');
});
