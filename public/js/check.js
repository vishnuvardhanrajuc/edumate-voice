import { displayedQuestion, questionVariant, rubricFor } from './coaching.js';
import { modelAnswer } from './model-answers.js';

export const isScored = (assessment) => !assessment?.answerAlreadySeen && !assessment?.conflicts?.length
  && assessment?.classification !== 'contradictory'
  && ['correct', 'partial', 'incorrect'].includes(assessment?.status || assessment?.classification);

const otherReasons = {
  en: ['Your answer contains conflicting claims. Recheck the ideas listed below.',
    'The check is paused and its evidence is available for this session.', 'Practice with the model answer is separate from completing a check.',
    'That request is outside the current check. You can return to the question or choose a topic from Explore.'],
  hi: ['जवाब में कुछ बातें आपस में मेल नहीं खातीं। नीचे दिए गए विचार दोबारा देखें।',
    'जाँच रुकी है। इस सत्र में आपकी प्रगति मौजूद है।', 'नमूना जवाब के साथ अभ्यास अलग से दर्ज होता है।',
    'यह सवाल मौजूदा जाँच से अलग है। जाँच पर लौटें या विषय सूची से नया विषय चुनें।'],
  hinglish: ['Answer mein kuch claims aapas mein match nahi karte. Neeche ke concepts dobara dekho.',
    'Check pause hai aur is session mein progress rakhi gayi hai.', 'Model answer ke saath practice alag record hoti hai.',
    'Yeh request current check se alag hai. Sawaal par wapas aao ya Explore se topic chuno.'],
};

const reasons = {
  en: {
    correct: 'You demonstrated every required concept for this check.',
    partial: 'You demonstrated part of the explanation. The tutor is asking about the missing part.',
    incorrect: 'Part of the answer conflicts with a required concept. The tutor will teach it another way.',
    uncertain: 'This answer did not give enough clear evidence to grade. Try the focused question.',
    'clarification-request': 'You asked for help with the question. It does not count as an academic attempt.',
    'answer-request': 'You asked to see the model answer. Try a different question to demonstrate what you understood.',
  },
  hi: {
    correct: 'आपने इस जाँच के सभी ज़रूरी विचार समझाए।',
    partial: 'आपने जवाब का एक हिस्सा समझाया। अब बाकी हिस्से पर सवाल है।',
    incorrect: 'जवाब का एक हिस्सा ज़रूरी विचार से मेल नहीं खाता। ट्यूटर उसे दूसरे तरीके से समझाएगा।',
    uncertain: 'जाँच के लिए जवाब अभी साफ़ नहीं है। छोटे सवाल का जवाब दें।',
    'clarification-request': 'आपने सवाल में मदद माँगी है। इसे जवाब की कोशिश नहीं गिना जाता।',
    'answer-request': 'आपने नमूना जवाब माँगा है। अपनी समझ दिखाने के लिए दूसरा सवाल आज़माएँ।',
  },
  hinglish: {
    correct: 'Is check ke saare zaroori concepts aapne samjhaye.',
    partial: 'Answer ka ek hissa sahi hai. Ab missing concept par sawaal hai.',
    incorrect: 'Answer ka ek hissa required concept se match nahi karta. Tutor use doosre tareeke se samjhayega.',
    uncertain: 'Grade karne ke liye answer abhi clear nahi hai. Chhote sawaal ka jawab do.',
    'clarification-request': 'Aapne sawaal mein help maangi. Yeh academic attempt nahi hai.',
    'answer-request': 'Aapne model answer maanga. Apni understanding dikhane ke liye doosra sawaal try karo.',
  },
};
export const assessmentReason = (language, classification) => reasons[language][classification]
  || otherReasons[language][['contradictory', 'paused', 'guided', 'unrelated'].indexOf(classification)];

export function assessmentDetails(topic, session, input, outcome, language, demonstrated = outcome.correct || [], action) {
  const variant = questionVariant(session);
  const required = rubricFor(topic, session).concepts.map(({ id }) => id);
  const classification = outcome.conflicts?.length ? 'contradictory' : outcome.status;
  return {
    ...outcome, topicId: topic.id, stage: variant === 'initial' ? 'initial' : 'reassessment', variant, classification,
    studentResponse: input,
    questionId: topic.id + ':' + variant,
    question: displayedQuestion(topic, session, language),
    required, demonstrated,
    missing: required.filter((id) => !demonstrated.includes(id)),
    contradicted: outcome.incorrect || [],
    additional: outcome.additional || [],
    explanation: assessmentReason(language, classification),
    modelAnswer: modelAnswer(topic.id, variant, language),
    hintAvailable: Boolean(topic.languages[language].hint),
    nextAction: action || ({ correct: 'review', partial: 'complete-answer', incorrect: 'reassess', contradictory: 'clarify', uncertain: 'clarify' })[classification],
    assistance: [...(session.assistance || [])],
    answerAlreadySeen: classification === 'guided' || Boolean(session.revealed?.includes(variant)),
  };
}
