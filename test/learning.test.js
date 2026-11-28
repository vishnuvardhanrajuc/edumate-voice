import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, classifyAnswer, createSession } from '../public/js/engine.js';
import { lesson } from '../public/js/lesson.js';
import { readProgress, saveProgress } from '../public/js/progress.js';
import { voiceCopy } from '../public/js/voice-copy.js';

const transcripts = {
  hi: ['न्यूटन का तीसरा नियम समझाओ', 'भारी स्केटर ज़्यादा बल लगाता है।', 'दोनों बल बराबर हैं और विपरीत दिशाओं में लगते हैं।'],
  en: ['Explain Newton’s Third Law.', 'The heavier skater pushes harder.', 'The forces are equal and opposite.'],
  hinglish: ['Newton ka third law samjhao.', 'Heavy skater zyada force lagata hai.', 'Dono forces barabar hain aur opposite directions mein lagti hain.'],
};

for (const [language, [start, misconception, correct]] of Object.entries(transcripts)) {
  test(`diagnoses and reassesses in ${language}`, () => {
    const copy = lesson.languages[language];
    const taught = advanceLesson(createSession(), start, language);
    assert.equal(taught.session.step, 'test');
    assert.deepEqual(taught.paragraphs, [copy.introduction, copy.question]);

    const adapted = advanceLesson(taught.session, misconception, language);
    assert.equal(adapted.session.step, 'adapt');
    assert.deepEqual(adapted.paragraphs, [copy.heavier, copy.alternative, copy.reassess]);

    const passed = advanceLesson(adapted.session, correct, language);
    assert.deepEqual(passed.session, { step: 'complete', adapted: true, evidence: null, revision: { task: 'lesson', phase: 'active' } });
    assert.equal(passed.paragraphs[0], copy.complete);
    assert.equal(passed.paragraphs.length, 3);
  });
}

test('keeps the learner in the demo when the starter is unclear', () => {
  const session = createSession();
  const response = advanceLesson(session, 'Explain black holes', 'en');
  assert.equal(response.session, session);
  assert.deepEqual(response.paragraphs, [voiceCopy.en.scope]);
  assert.equal(advanceLesson(session, 'Explain Kepler’s First Law.', 'en').session, session);
  assert.deepEqual(advanceLesson(session, '  ', 'en').paragraphs, []);
});

test('addresses the direction misconception and gives context-specific feedback on retry', () => {
  const copy = lesson.languages.en;
  const { session } = advanceLesson(createSession(), copy.starter, 'en');
  const adapted = advanceLesson(session, 'They are equal, going in the same direction.', 'en');
  assert.equal(adapted.paragraphs[0], copy.direction);
  const retry = advanceLesson(adapted.session, 'The wall pushes with less force.', 'en');
  assert.equal(retry.session.step, 'adapt');
  assert.deepEqual(retry.paragraphs, [copy.wallSize, copy.reassess]);
});

test('follows up on partial answers and preserves a confirmed part while clarifying', () => {
  const copy = lesson.languages.en;
  const { session } = advanceLesson(createSession(), copy.starter, 'en');
  const partial = advanceLesson(session, 'They are equal.', 'en');
  assert.deepEqual(partial.paragraphs, [copy.missingDirection]);
  const unclear = advanceLesson(partial.session, 'I am thinking about it.', 'en');
  assert.equal(unclear.session.step, 'test');
  assert.deepEqual(unclear.session.evidence, partial.session.evidence);
  assert.equal(unclear.assessment.status, 'uncertain');
  assert.deepEqual(unclear.paragraphs, ['Do the two forces point in the same direction or in opposite directions?']);
  const passed = advanceLesson(unclear.session, 'Opposite.', 'en');
  assert.deepEqual(passed.session, { step: 'complete', adapted: false, evidence: null, revision: { task: 'lesson', phase: 'active' } });
});

test('does not treat negated keywords as evidence of understanding', () => {
  assert.equal(classifyAnswer('Equal and not opposite.'), 'direction');
  assert.equal(classifyAnswer('The forces aren’t equal and point in opposite directions.'), 'heavier');
  assert.equal(classifyAnswer('Force barabar nahi, direction opposite hai.'), 'heavier');
  assert.equal(classifyAnswer('Neither exerts more force; they do not exert more force.'), 'clarify');
  assert.equal(classifyAnswer('They do not exert more force. They push equally in opposite directions.'), 'complete');
  assert.equal(classifyAnswer('I am not sure if they are equal and opposite.'), 'clarify');
  assert.equal(classifyAnswer('Are they equal and opposite?'), 'clarify');
});

test('stores unique lesson IDs alongside previously saved completions', () => {
  const data = new Map([['edumate-voice.progress.v1', '["another-lesson"]']]);
  const storage = {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
  };
  const completed = new Set([lesson.id]);
  assert.equal(saveProgress(storage, completed), true);
  assert.equal(saveProgress(storage, completed), true);
  assert.deepEqual([...readProgress(storage)], ['another-lesson', lesson.id]);
});

test('handles invalid or blocked local storage', () => {
  const invalid = { getItem: () => '{invalid' };
  const blocked = {
    getItem() { throw new Error('Storage blocked'); },
    setItem() { throw new Error('Storage blocked'); },
  };
  assert.equal(readProgress(invalid).size, 0);
  assert.equal(readProgress(blocked).size, 0);
  assert.equal(saveProgress(blocked, new Set([lesson.id])), false);
});
