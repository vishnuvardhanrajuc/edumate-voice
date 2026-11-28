import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, classifyAnswer, createSession } from '../public/js/engine.js';
import { conversationCommand, languageInstruction } from '../public/js/conversation.js';
import { detectInputLanguage, normalizeSpeech, recognitionLanguage, responseLanguage } from '../public/js/language.js';

test('detects phonetic English without treating its Devanagari script as Hindi', () => {
  const text = 'बोथ फोर्सज अरे इक्वल एंड देयर डायरेक्शंस आर अपोजिट';
  assert.equal(normalizeSpeech(text), 'both forces are equal and their directions are opposite');
  assert.equal(detectInputLanguage(text), 'en');
  assert.equal(classifyAnswer(text), 'complete');
  assert.equal(classifyAnswer('बोथ फोर्सज अरे इक्वल बट नॉट अपोजिट'), 'direction');
  assert.equal(classifyAnswer('इक्वल और अपोजिट नहीं'), 'direction');
  assert.equal(detectInputLanguage('न्यूटन का तीसरा नियम समझाओ'), 'hi');
  assert.equal(detectInputLanguage('Newton ka teesra law'), 'hinglish');
  assert.equal(detectInputLanguage('फोर्स बराबर है'), 'hinglish');
});

test('keeps input detection, tutor preference and browser locale independent', () => {
  assert.equal(responseLanguage('hi', 'en'), 'hi');
  assert.equal(responseLanguage('auto', 'en'), 'en');
  assert.equal(responseLanguage('auto', 'hinglish'), 'hinglish');
  assert.equal(recognitionLanguage('hi-IN', 'en', 'en'), 'hi-IN');
  assert.equal(recognitionLanguage('auto', 'auto', 'en'), 'en-IN');
  assert.equal(recognitionLanguage('auto', 'auto', 'hinglish'), 'hi-IN');
  assert.deepEqual(languageInstruction('इंग्लिश में बोलो'), { language: 'en', persistent: true });
  assert.deepEqual(languageInstruction('switch to Auto'), { language: 'auto', persistent: true });
  assert.deepEqual(languageInstruction('Photosynthesis simple Hindi mein samjhao'), { language: 'hi', persistent: false });
});

test('detects requests for help and voice controls without grading them', () => {
  const { session } = advanceLesson(createSession(), 'Newton third law', 'en');
  for (const [utterance, type] of [['एक बार फिर बताइए', 'repeat'], ['एक्सप्लेन अगेन', 'repeat'],
    ['आसान शब्दों में समझाओ', 'simpler'], ['give me a hint', 'hint'], ['another example', 'example'],
    ['what do you mean?', 'clarify']]) {
    assert.equal(conversationCommand(utterance), type);
    const result = advanceLesson(session, utterance, 'hi');
    if (type === 'clarify') {
      assert.equal(result.session.step, session.step);
      assert.equal(result.session.evidence, session.evidence);
    } else assert.equal(result.session.step, session.step);
    assert.equal(result.assessment.classification, 'clarification-request');
    assert.equal(result.help, type);
    assert.ok(result.paragraphs.every(Boolean));
  }
  assert.equal(advanceLesson(createSession(), 'रुको', 'hi').control, 'pause');
  assert.equal(conversationCommand('the wall does not stop the force'), null);
});
