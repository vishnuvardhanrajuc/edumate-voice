import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { emptyLearning, recordLearning } from '../public/js/progress.js';
import { buildPassport } from '../public/js/passport.js';
import { getTopic } from '../public/js/topics.js';

test('the reported exchange diagnoses no motion and reassesses without penalizing the ambiguous answer', () => {
  const topic = getTopic('newtons-first-law');
  const start = beginLesson(topic, 'en');
  const unsure = advanceLesson(start.session, 'it could be zero', 'en');
  assert.equal(unsure.assessment.status, 'uncertain');
  assert.match(unsure.paragraphs[0], /keep the same velocity or stop/u);
  const empty = recordLearning(emptyLearning(), topic, start);
  assert.equal(recordLearning(empty, topic, unsure), empty);
  const wrong = advanceLesson(unsure.session, 'no motion', 'en');
  assert.equal(wrong.assessment.misconception, 'natural-stop');
  assert.equal(wrong.session.step, 'adapt');
  assert.match(wrong.paragraphs[0], /zero change in velocity/u);
  assert.deepEqual(wrong.paragraphs.slice(1), [topic.languages.en.alternative, topic.languages.en.reassess]);
  const partial = advanceLesson(wrong.session, 'it keeps rolling', 'en');
  assert.equal(partial.assessment.status, 'partial');
  assert.match(partial.paragraphs[1], /kind of net force/u);
  const passed = advanceLesson(partial.session, 'a non-zero net force can change it', 'en');
  assert.equal(passed.completed, topic.id);
  const passport = buildPassport([wrong, partial, passed].reduce((data, turn) => recordLearning(data, topic, turn), empty));
  assert.equal(passport.misconceptions[0].resolved, true);
  assert.equal(passport.first.total, 1);
});

test('repeated uncertainty adds tailored support and preserves confirmed evidence', () => {
  const topic = getTopic('photosynthesis');
  const { session } = beginLesson(topic, 'en');
  let result = advanceLesson(session, 'water', 'en');
  assert.match(result.paragraphs[1], /which gas/iu);
  const replies = [];
  for (const text of ['It could be zero', 'Maybe?', 'still thinking', 'hmm']) {
    result = advanceLesson(result.session, text, 'en');
    assert.equal(result.assessment.status, 'uncertain');
    assert.deepEqual(result.session.evidence, ['water']);
    replies.push(result.paragraphs.join(' '));
  }
  assert.equal(new Set(replies).size, 4);
  assert.match(replies[1], /from air/u);
  assert.equal(advanceLesson(result.session, 'carbon dioxide and glucose', 'en').completed, topic.id);
});

const spoken = [
  ['newtons-first-law', 'नो मोशन', 'incorrect'],
  ['newtons-second-law', 'हाफ', 'partial'],
  ['newtons-third-law', 'both go left', 'incorrect'],
  ['gravitation', 'bhari ball pehle', 'incorrect'],
  ['ohms-law', 'रेसिस्टेंस', 'partial'],
  ['acids-bases-ph', 'बेसिक', 'incorrect'],
  ['chemical-reactions', 'physical', 'incorrect'],
  ['atomic-structure', 'आठ', 'partial'],
  ['photosynthesis', 'mitti', 'incorrect'],
  ['human-respiration', 'breathing', 'incorrect'],
  ['cell-structure', 'sab kuch', 'incorrect'],
  ['heredity', 'short', 'incorrect'],
  ['linear-equations', 'एक तरफ', 'incorrect'],
  ['quadratic-equations', 'दो', 'partial'],
  ['pythagorean-theorem', '7 metres', 'incorrect'],
];
for (const [id, answer, status] of spoken) {
  test(`${id} evaluates the short spoken response ${answer}`, () => {
    const topic = getTopic(id);
    assert.equal(advanceLesson(beginLesson(topic, 'hi').session, answer, 'hi').assessment.status, status);
  });
}

test('accepts alternate correct phrasing and retains the meaning of negation', () => {
  const topic = getTopic('newtons-first-law');
  for (const answer of ['It keeps going at the same speed. An outside force can change it.',
    'कॉन्स्टेंट वेलोसिटी, अनबैलेंस्ड फोर्स', 'Same speed se chalte rahenge; unbalanced force']) {
    assert.equal(advanceLesson(beginLesson(topic, 'en').session, answer, 'en').completed, topic.id);
  }
  const verdict = (id, answer) => advanceLesson(beginLesson(getTopic(id), 'en').session, answer, 'en').assessment.status;
  assert.equal(verdict('ohms-law', 'The current doubles and resistance also doubles.'), 'incorrect');
  assert.equal(verdict('human-respiration', 'Cells don’t use oxygen; glucose releases energy.'), 'incorrect');
  assert.equal(verdict('newtons-third-law', 'Equal but both go left.'), 'incorrect');
});

test('a yes or no answers a focused yes/no prompt rather than the whole initial check', () => {
  const topic = getTopic('gravitation');
  const { session } = beginLesson(topic, 'en');
  assert.equal(advanceLesson(session, 'yes', 'en').assessment.status, 'uncertain');
  const direction = advanceLesson(session, 'downwards', 'en');
  assert.match(direction.paragraphs[1], /at the same rate/u);
  assert.equal(advanceLesson(direction.session, 'yes', 'en').completed, topic.id);
  assert.deepEqual(advanceLesson(direction.session, 'no', 'en').assessment.incorrect, ['same-free-fall-acceleration']);
});
