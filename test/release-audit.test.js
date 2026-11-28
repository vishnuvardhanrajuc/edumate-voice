import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAnswer } from '../public/js/assessment.js';
import { isScored } from '../public/js/check.js';
import { conversationCommand } from '../public/js/conversation.js';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { modelAnswer } from '../public/js/model-answers.js';
import { questionVariant, rubricFor } from '../public/js/coaching.js';
import { buildPassport } from '../public/js/passport.js';
import { personalizedTurn } from '../public/js/personalization.js';
import { emptyLearning, learningStorageKey, readLearning, recordLearning } from '../public/js/progress.js';
import { getTopic, topics } from '../public/js/topics.js';

const teach = (id) => beginLesson(getTopic(id), 'en').session;
const respond = (session, input) => advanceLesson(session, input, 'en');

test('reported failures use shared assessment and help routes', () => {
  const first = teach('newtons-first-law');
  const unclear = respond(first, 'It could be zero.');
  assert.equal(unclear.assessment.classification, 'uncertain');
  assert.equal(unclear.assessment.misconception, null);
  assert.match(unclear.paragraphs[0], /keep the same velocity or stop/u);
  assert.equal(respond(unclear.session, 'No motion.').assessment.misconception, 'natural-stop');

  const photosynthesis = teach('photosynthesis');
  const inputs = respond(photosynthesis, 'Light and chlorophyll.');
  assert.equal(inputs.assessment.misconception, 'inputs-vs-enablers');
  assert.deepEqual(inputs.assessment.additional, ['light-energy', 'chlorophyll-pigment']);
  assert.equal(inputs.assessment.questionId, 'photosynthesis:initial');
  assert.ok(inputs.paragraphs.some((value) => /pigment/u.test(value)));
  assert.match(inputs.paragraphs.at(-1), /spinach/u);
  const qualified = respond(photosynthesis, 'Light gives energy and chlorophyll is a pigment.');
  assert.equal(qualified.assessment.misconception, null);
  assert.equal(respond(inputs.session, 'Carbon dioxide and water make glucose.').completed, 'photosynthesis');

  const third = teach('newtons-third-law');
  assert.equal(respond(third, 'बोथ फोर्सज अरे इक्वल एंड देयर डायरेक्शंस आर अपोजिट').completed, 'newtons-third-law');
  const help = respond(third, 'Explain differently.');
  assert.equal(help.assessment.classification, 'clarification-request');
  assert.equal(isScored(help.assessment), false);
  assert.equal(help.session.step, third.step);
});

test('all 135 localized model answers match the rubric and exact question variant', () => {
  for (const topic of topics) for (const variant of ['initial', 'reassessment', 'transfer']) for (const language of ['en', 'hi', 'hinglish']) {
    const rubric = rubricFor(topic, { questionVariant: variant });
    assert.equal(evaluateAnswer(modelAnswer(topic.id, variant, language), rubric).status, 'correct',
      [topic.id, variant, language].join(' / '));
  }
});

test('math checks reject a plausible result with explicitly false reasoning or extra roots', () => {
  const examples = [
    ['linear-equations', 'x = 7. Subtract 3 from both sides of x + 3 = 8. The printed example said 5.'],
    ['linear-equations', 'x = 5. Subtract 2 from both sides.'],
    ['linear-equations', '7. Subtract 3 from both sides. The book says 5.'],
    ['quadratic-equations', '2 or 3 or -7. Each value makes a factor zero.'],
    ['quadratic-equations', 'x = 2 or x = 3.5.'],
    ['quadratic-equations', '2 and 3 are not roots.'],
    ['quadratic-equations', '2 and 3 are roots. Also 7.'],
    ['pythagorean-theorem', '5 metres. Add the squares, 9 + 16 = 26.'],
    ['pythagorean-theorem', '5 metres. Add the squares, 3 + 4 = 25.'],
  ];
  for (const [topic, phrase] of examples) {
    const result = respond(teach(topic), phrase);
    assert.equal(result.assessment.status, 'incorrect', phrase);
    assert.equal(result.completed, undefined, phrase);
  }
  assert.equal(respond(teach('linear-equations'), examples[0][1]).assessment.classification, 'incorrect');
  assert.equal(respond(teach('linear-equations'), 'x is 5 and x is 7. Subtract 3 from both sides.').assessment.classification, 'contradictory');
  assert.equal(respond(teach('pythagorean-theorem'), '5 metres. 3² + 4² = 25.').completed, 'pythagorean-theorem');
  assert.equal(respond(teach('quadratic-equations'), 'The roots are 2 and 3.').completed, 'quadratic-equations');
});

test('localized voice controls, paused checkpoint, answer disclosure and Passport stay distinct', () => {
  const commandExamples = [
    ['hint', 'Give me a hint', 'संकेत दो', 'Hint do'],
    ['answer', 'Show correct answer', 'सही जवाब दिखाओ', 'Sahi jawab dikhao'],
    ['example', 'Explain differently', 'दूसरे तरीके से समझाओ', 'Dusre tareeke se samjhao'],
    ['repeat-question', 'Repeat question', 'सवाल दोहराओ', 'Question repeat karo'],
    ['another', 'Try another question', 'दूसरा सवाल पूछो', 'Dusra question do'],
    ['dont-know', 'I don’t know', 'मुझे नहीं पता', 'Mujhe nahi pata'],
    ['skip', 'Skip for now', 'अभी छोड़ो', 'Abhi skip karo'],
    ['continue', 'Continue learning', 'पढ़ाई जारी रखो', 'Learning continue karo'],
  ];
  for (const [command, ...phrases] of commandExamples) {
    for (const phrase of phrases) assert.equal(conversationCommand(phrase), command, phrase);
  }
  const topic = getTopic('linear-equations');
  const started = beginLesson(topic, 'en');
  const coached = respond(started.session, 'I don’t know');
  const revealed = respond(coached.session, 'Show correct answer');
  assert.equal(revealed.assessment.classification, 'answer-request');
  assert.equal(revealed.completed, undefined);
  assert.equal(revealed.paragraphs.at(-1), topic.languages.en.reassess);
  const paused = respond(revealed.session, 'Skip for now');
  assert.equal(paused.session.step, 'paused');
  let data = emptyLearning();
  for (const event of [started, coached, revealed, paused]) data = recordLearning(data, topic, event, 10);
  assert.equal(data.lessons[topic.id].attempts.length, 0);
  const continued = personalizedTurn('continue', data, teach('photosynthesis'), 'en');
  assert.equal(continued.paragraphs.at(-1), topic.languages.en.reassess);
  const passed = respond(continued.session, '6; subtract 2 from both sides.');
  data = recordLearning(data, topic, passed, 20);
  const passport = buildPassport(data);
  assert.equal(passport.started, 1);
  assert.equal(passport.completed, 1);
  assert.deepEqual(passport.checks, { independent: 0, assisted: 1, afterHint: 1, partial: 0, incorrect: 0, hints: 1, reveals: 1 });
  assert.equal(passport.reassessments.passed, 1);
  assert.doesNotMatch(JSON.stringify(data), /subtract 2|show correct answer/i);
});

test('a directly revealed reassessment cannot resolve prior misconception evidence', () => {
  const topic = getTopic('newtons-third-law');
  const started = beginLesson(topic, 'en');
  const wrong = respond(started.session, 'The heavier skater pushes harder');
  const reveal = respond(wrong.session, 'Show correct answer');
  const other = respond(reveal.session, 'Try another question');
  assert.notEqual(questionVariant(other.session), 'reassessment');
  const answer = respond({ ...reveal.session, questionVariant: 'reassessment' }, reveal.assessment.modelAnswer);
  assert.equal(answer.assessment.answerAlreadySeen, true);
  assert.equal(answer.completed, undefined);
  const data = [started, wrong, reveal, answer].reduce((history, event) => recordLearning(history, topic, event), emptyLearning());
  const passport = buildPassport(data);
  assert.equal(passport.reassessments.passed, 0);
  assert.equal(passport.checks.assisted, 0);
  assert.equal(passport.misconceptions[0].resolved, false);
});

test('Newton’s First Law acknowledges the reported answer, avoids reveal loops and keeps the next check after pause', () => {
  let result = respond(teach('newtons-first-law'), 'Zero net force does not imply zero motion.');
  assert.equal(result.assessment.status, 'partial');
  assert.deepEqual(result.assessment.demonstrated, []);
  assert.match(result.paragraphs[0], /can be moving even when its net force is zero/u);
  for (const input of ['Show correct answer.', 'Explain differently.', 'Show correct answer.', 'Skip for now.']) {
    result = respond(result.session, input);
  }
  assert.equal(result.session.step, 'paused');
  assert.equal(questionVariant(result.session), 'transfer');
  const resumed = respond(result.session, 'Continue learning.');
  assert.match(resumed.paragraphs.at(-1), /puck/u);
  assert.equal(respond(resumed.session, 'The puck travels east at constant velocity until an unbalanced sideways force acts.').completed,
    'newtons-first-law');
});

test('all topics disclose distinct questions and provide a separate guided checkpoint when the bank is exhausted', () => {
  for (const topic of topics) {
    let result = beginLesson(topic, 'en');
    let learning = recordLearning(emptyLearning(), topic, result, 1);
    const ids = [];
    for (let index = 0; index < 3; index++) {
      result = respond(result.session, 'Show correct answer');
      ids.push(result.assessment.questionId);
      learning = recordLearning(learning, topic, result, index + 2);
    }
    assert.equal(new Set(ids).size, 3, topic.id);
    assert.equal(result.session.step, 'guided');
    assert.equal(learning.lastLesson.step, 'guided');
    assert.equal(buildPassport(learning).checks.reveals, 3);
    assert.equal(buildPassport(learning).guidedRounds, 1);
    assert.equal(buildPassport(learning).completed, 0);
    const next = personalizedTurn('continue', learning, result.session, 'en');
    assert.match(next.paragraphs[0], /familiar/u);
    assert.equal(next.session.revealed.length, 0);
    assert.equal(respond(next.session, modelAnswer(topic.id, 'transfer', 'en')).assessment.classification, 'guided');
  }
});

test('short responses accumulate within each of the 15 initial questions and drive a saved revision task', () => {
  const samples = [
    ['constant velocity', 'nonzero net force'], ['half', 'force divided by mass'], ['equal', 'opposite'],
    ['downwards', 'same acceleration'], ['doubles', 'resistance stays the same'], ['acidic', 'below 7'],
    ['gas', 'new substance'], ['eight', 'protons'], ['water', 'carbon dioxide', 'glucose'],
    ['oxygen', 'glucose', 'energy'], ['DNA', 'selectively permeable'], ['tall', 'yes'],
    ['5', 'subtract 3 from both sides'], ['2', '3'], ['5 metres', 'add the squares'],
  ];
  for (const [index, topic] of topics.entries()) {
    let result = beginLesson(topic, 'en');
    let history = recordLearning(emptyLearning(), topic, result, 1);
    for (const [turn, input] of samples[index].entries()) {
      result = respond(result.session, input);
      history = recordLearning(history, topic, result, turn + 2);
      const last = turn === samples[index].length - 1;
      assert.equal(result.assessment.status, last ? 'correct' : 'partial', topic.id + ' / ' + input);
      assert.equal(result.assessment.demonstrated.length, turn + 1, topic.id);
    }
    const passport = buildPassport(history);
    assert.equal(passport.completed, 1);
    assert.equal(passport.checks.independent, 1);
    assert.equal(passport.first.correct, 0);
    assert.equal(passport.recommendation.topicId, topic.id);
    assert.ok(personalizedTurn('study', history, result.session, 'en').paragraphs[0].length > 30);
  }
});

test('switching topics preserves a paused question, exposure and rubric evidence', () => {
  const first = getTopic('newtons-first-law');
  const other = getTopic('photosynthesis');
  const results = [beginLesson(first, 'en')];
  for (const line of ['Show correct answer', 'Constant velocity', 'Skip for now']) {
    results.push(respond(results.at(-1).session, line));
  }
  const saved = results.reduce((history, event) => recordLearning(history, first, event, 1), emptyLearning());
  const switched = recordLearning(saved, other, beginLesson(other, 'en'), 2);
  const serialized = JSON.stringify(switched);
  const restored = readLearning({ getItem: (key) => key === learningStorageKey ? serialized : null });
  assert.equal(restored.lastLesson.topicId, other.id);
  assert.equal(buildPassport(restored).topicStates[first.id].step, 'paused');
  assert.deepEqual(restored.lessons[first.id].checkpoint.evidence, ['constant-velocity']);
  assert.deepEqual(restored.lessons[first.id].checkpoint.revealed, ['initial']);
  assert.doesNotMatch(serialized, /Show correct answer|Toy cart/u);
});

test('reassessment drops disputed evidence and retains undisputed evidence from earlier turns', () => {
  const initial = teach('photosynthesis');
  const wrong = respond(initial, 'Plants get food from the soil.');
  const partial = respond(wrong.session, 'Water and carbon dioxide.');
  const conflict = respond(partial.session, 'It makes water but uses carbon dioxide.');
  assert.equal(conflict.assessment.classification, 'contradictory');
  assert.deepEqual(conflict.session.evidence, ['carbon-dioxide']);
  assert.deepEqual(conflict.assessment.conflicts, ['water']);
  assert.equal(respond(conflict.session, 'Water and glucose.').completed, 'photosynthesis');
});

test('malformed saved learning fields cannot create progress or block continuation', () => {
  const saved = {
    version: 2,
    completed: [5, null, 'invalid-topic'],
    lessons: {
      'newtons-third-law': { attempts: [null, { status: 'uncertain' }], hintsRequested: -10, answersRevealed: 'many' },
      photosynthesis: { started: 'yes', attempts: 'corrupted' },
    },
    recent: [null, false, { topicId: 'invalid-topic' }],
    lastLesson: { topicId: 'newtons-third-law', step: 'paused', resumeStep: 'bad', evidence: ['constructor'], assistance: ['invalid'] },
  };
  const model = readLearning({ getItem: (key) => key === learningStorageKey ? JSON.stringify(saved) : null });
  const passport = buildPassport(model);
  assert.equal(passport.completed, 0);
  assert.equal(passport.started, 1);
  assert.equal(passport.checks.reveals, 0);
  assert.equal(passport.checks.hints, 0);
  assert.deepEqual(passport.recent, []);
  const resumed = personalizedTurn('continue', model, teach('photosynthesis'), 'en');
  assert.equal(resumed.session.step, 'test');
  assert.ok(resumed.paragraphs.every((line) => typeof line === 'string'));
});
