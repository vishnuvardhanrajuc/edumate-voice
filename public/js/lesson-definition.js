const prompts = {
  en: {
    htmlLang: 'en', voiceLang: 'en-IN',
    clarify: 'I need a little more detail. Try answering the question in your own words.',
    partial: 'You’ve got part of it. Can you add the other part?',
    complete: 'You’ve completed the understanding check.',
  },
  hi: {
    htmlLang: 'hi', voiceLang: 'hi-IN',
    clarify: 'थोड़ा और बताइए। सवाल का जवाब अपने शब्दों में दें।',
    partial: 'जवाब का एक हिस्सा सही है। दूसरा हिस्सा भी बता सकते हैं?',
    complete: 'आपने समझ की जाँच पूरी कर ली।',
  },
  hinglish: {
    htmlLang: 'hi-Latn', voiceLang: 'en-IN',
    clarify: 'Thoda aur batao. Question ka jawab apne words mein do.',
    partial: 'Ek part sahi hai. Doosra part bhi bata sakte ho?',
    complete: 'Aapne understanding check poora kar liya.',
  },
};

export function defineLesson({ id, subject, grade, aliases, concepts, mistake, additional = [], supportingClaim, otherMistakes = [], reassessment, transfer, content }) {
  const languages = Object.fromEntries(Object.entries(content).map(([language, copy]) => [
    language, { ...prompts[language], ...copy, [mistake.id]: copy.feedback },
  ]));
  return {
    id, subject, grade, aliases, languages,
    rubric: { concepts, misconceptions: [mistake, ...otherMistakes], additional, supportingClaim },
    reassessmentRubric: reassessment ? {
      concepts: reassessment.concepts, misconceptions: [reassessment.mistake || mistake, ...otherMistakes], additional, supportingClaim,
    } : undefined,
    transferRubric: transfer ? { concepts: transfer, misconceptions: [mistake, ...otherMistakes], additional, supportingClaim } : undefined,
  };
}
