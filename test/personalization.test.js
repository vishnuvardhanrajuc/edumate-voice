import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson, createSession } from '../public/js/engine.js';
import { personalizedCommand, personalizedTurn } from '../public/js/personalization.js';
import { emptyLearning, recordLearning } from '../public/js/progress.js';
import { defaultTopic } from '../public/js/topics.js';

test('routes the seven personal commands in all tutoring languages', () => {
  const examples = {
    study: ['What should I study today?', 'आज क्या पढ़ूँ?', 'Aaj kya padhu?'],
    weak: ['Which topics am I weak in?', 'मैं किन विषयों में कमज़ोर हूँ?', 'Mere weak topics batao'],
    mistakes: ['Help me revise my mistakes.', 'मेरी गलतियाँ समझाओ।', 'Meri mistakes revise karao'],
    continue: ['Continue my previous lesson', 'पिछला पाठ जारी रखो', 'Pichhla lesson continue karo'],
    progress: ['Show my progress', 'मेरी प्रगति दिखाओ', 'Mera progress dikhao'],
    learned: ['What have I learned?', 'मैंने क्या सीखा?', 'Maine kya seekha hai?'],
    revision: ['Start a revision session', 'दोहराना शुरू करो', 'Revision shuru karo'],
  };
  for (const [command, inputs] of Object.entries(examples)) {
    for (const input of inputs) assert.equal(personalizedCommand(input), command, input);
  }
  assert.equal(personalizedCommand('The force on the skater is equal and opposite'), null);
});

test('empty history and saved revision commands use actual outcomes', () => {
  const empty = emptyLearning();
  const session = createSession();
  assert.equal(personalizedTurn('continue', empty, session, 'en').route, 'explore');
  assert.match(personalizedTurn('progress', empty, session, 'en').paragraphs[0], /0 of 15/u);
  assert.equal(personalizedTurn('revision', empty, session, 'en').started, undefined);

  const taught = beginLesson(defaultTopic, 'en');
  const wrong = advanceLesson(taught.session, 'The heavier skater pushes harder.', 'en');
  const saved = recordLearning(empty, defaultTopic, wrong, 500);
  const advice = personalizedTurn('study', saved, wrong.session, 'en');
  assert.match(advice.paragraphs[0], /heavier skater/u);
  assert.equal(advice.session, wrong.session);
  assert.equal(personalizedTurn('continue', saved, session, 'en').session.step, 'adapt');
  assert.equal(personalizedTurn('mistakes', saved, session, 'en').session.step, 'adapt');
  assert.equal(personalizedTurn('weak', saved, session, 'en').route, 'passport');
});
