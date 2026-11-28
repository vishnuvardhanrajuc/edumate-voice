import { evaluateAnswer } from './assessment.js';
import { asksAboutQuestion, conversationCommand } from './conversation.js';
import { detectTopicIntent, isLessonStart, requestsExplanation, topicConfirmation } from './intent.js';
import { normalizeSpeech } from './language.js';
import { defaultTopic, getTopic } from './topics.js';
import { resolveTopicRequest } from './topic-intent.js';
import { voiceCopy } from './voice-copy.js';
import { assessmentPrompt, clarifyAnswer, displayedQuestion, fullQuestion, focusedQuestion, missingConcept, questionVariant, rubricFor } from './coaching.js';
import { assessmentDetails } from './check.js';
import { modelAnswer } from './model-answers.js';
import { describeRevision, reviewRevision, startRevision } from './revision-practice.js';

const yesNoConcepts = new Set(['same-free-fall-acceleration', 'recessive-allele-can-pass']);

export function classifyAnswer(input) {
  const assessment = evaluateAnswer(input, defaultTopic.rubric);
  if (assessment.misconception) return assessment.misconception;
  if (assessment.status === 'correct') return 'complete';
  if (assessment.status === 'partial') return defaultTopic.focus[assessment.correct[0]];
  return 'clarify';
}

export function createSession(topic = defaultTopic) {
  const state = { step: 'listen', adapted: false, evidence: null };
  if (topic !== defaultTopic) state.topicId = topic.id;
  return state;
}

export function beginLesson(topic, language, simpler = false) {
  const copy = topic.languages[language];
  const state = { ...createSession(topic), step: 'test' };
  return { session: state, paragraphs: [simpler ? copy.simpler : copy.introduction, copy.question], started: true };
}

const checkpointCopy = {
  en: { paused: 'This check is paused. Say “continue learning” when you’re ready.', choose: 'Choose a topic first to open an understanding check.' },
  hi: { paused: 'जाँच रुकी हुई है। तैयार हों तो कहें “पढ़ाई जारी रखो”।', choose: 'समझ जाँच शुरू करने के लिए पहले एक विषय चुनें।' },
  hinglish: { paused: 'Check pause hai. Ready ho to “continue learning” bolo.', choose: 'Understanding check ke liye pehle ek topic chuno.' },
};

const withAssistance = (session, kind) => ({ ...session, assistance: [...new Set([...(session.assistance || []), kind])] });
const courtesies = {
  en: { greet: 'Hello!', thanks: 'You’re welcome.', acknowledge: 'Okay.' },
  hi: { greet: 'नमस्ते!', thanks: 'आपका स्वागत है।', acknowledge: 'ठीक है।' },
  hinglish: { greet: 'Namaste!', thanks: 'Koi baat nahi.', acknowledge: 'Theek hai.' },
};
const extraCopy = {
  en: ['You’ve finished guided practice and seen all three model answers. Continue learning to start another check without replaying the lesson.',
    'Some questions will be familiar. Apply the idea in your own words. This round counts as practice with help.',
    'Right. An object can be moving even when its net force is zero.', 'Two claims in your answer conflict. Let’s check which one applies here.',
    'Use your own explanation to show how the idea applies here.'],
  hi: ['मार्गदर्शित अभ्यास पूरा है और आपने तीनों नमूना जवाब देख लिए हैं। पाठ दोहराए बिना नई जाँच के लिए “पढ़ाई जारी रखो” कहें।',
    'कुछ सवाल जाने-पहचाने होंगे। विचार अपने शब्दों में लागू करें। यह मदद के साथ अभ्यास है।',
    'सही कहा। कुल बल शून्य होने पर भी वस्तु चल सकती है।', 'आपके जवाब की दो बातें आपस में मेल नहीं खातीं। देखें यहाँ कौन सी बात लागू होती है।',
    'इस उदाहरण में विचार कैसे लागू होता है, अपने शब्दों में बताएँ।'],
  hinglish: ['Guided practice poori hai aur aapne teenon model answers dekhe hain. Lesson repeat kiye bina naya check shuru karne ke liye “continue learning” bolo.',
    'Kuch questions familiar honge. Idea apne words mein apply karo. Yeh practice help ke saath count hogi.',
    'Sahi kaha. Zero net force par bhi object move kar sakta hai.', 'Aapke answer ki do baatein ek doosre se match nahi karti hain. Dekho yahan kaunsi baat apply hoti hai.',
    'Is example mein idea kaise apply hota hai, apne words mein batao.'],
};
const variants = ['reassessment', 'transfer', 'initial'];

function changeQuestion(session, variant) {
  const { disputed, ...state } = session;
  return { ...state, step: variant === 'initial' && !session.adapted ? 'test' : 'adapt',
    questionVariant: variant, evidence: null, recovery: 0 };
}

function unseenQuestion(session) {
  return variants.find((variant) => variant !== questionVariant(session) && !session.revealed?.includes(variant));
}

function repeatedModel(topic, session, input) {
  const response = normalizeSpeech(input);
  return (session.familiar ? variants : session.revealed || []).some((variant) => ['en', 'hi', 'hinglish'].some((language) =>
    response === normalizeSpeech(modelAnswer(topic.id, variant, language))));
}

function helpReply(session, topic, language, kind, input) {
  const copy = topic.languages[language];
  const words = checkpointCopy[language];
  const assessing = ['test', 'adapt'].includes(session.step);
  const details = (status, action, state = session) => assessmentDetails(topic, state, input, { status, kind },
    language, state.evidence || [], action);
  if (session.step === 'guided') {
    if (kind !== 'continue') return { session, paragraphs: [extraCopy[language][0]], clarification: true };
    const resumed = changeQuestion({ ...session, revealed: [], familiar: true }, 'transfer');
    return { session: resumed, paragraphs: [extraCopy[language][1], fullQuestion(topic, resumed, language)],
      assessment: details('clarification-request', 'try-another', resumed), checkpoint: true };
  }
  if (session.step === 'paused') {
    if (kind !== 'continue') return { session, paragraphs: [words.paused], clarification: true };
    const { resumeStep, ...saved } = session;
    const resumed = { ...saved, step: resumeStep };
    return { session: resumed, paragraphs: assessmentPrompt(topic, resumed, language),
      assessment: details('clarification-request', 'retry', resumed), checkpoint: true };
  }
  if (!assessing) {
    if (['hint', 'simpler', 'example', 'repeat'].includes(kind)) {
      return { session, paragraphs: [({ hint: copy.hint, simpler: copy.simpler, example: copy.alternative, repeat: copy.introduction })[kind]], help: kind };
    }
    if (session.step === 'complete') return startRevision(session, topic, language);
    return { session, paragraphs: [words.choose], clarification: true };
  }
  if (kind === 'skip') {
    return { session: { ...session, resumeStep: session.step, step: 'paused' }, paragraphs: [words.paused],
      assessment: details('paused', 'continue'), checkpoint: true };
  }
  if (kind === 'continue' || kind === 'repeat-question') {
    return { session, paragraphs: [displayedQuestion(topic, session, language)],
      assessment: details('clarification-request', 'retry') };
  }
  if (kind === 'another' || kind === 'answer') {
    if (kind === 'another') {
      const variant = unseenQuestion(session);
      if (!variant) return { session, paragraphs: [fullQuestion(topic, session, language)],
        assessment: details('clarification-request', 'retry') };
      const switching = changeQuestion(session, variant);
      return { session: switching, paragraphs: [fullQuestion(topic, switching, language)],
        assessment: details('clarification-request', 'try-another', switching), checkpoint: true };
    }
    const revealed = [...new Set([...(session.revealed || []), questionVariant(session)])];
    const supported = withAssistance({ ...session, revealed }, 'model-answer');
    const variant = unseenQuestion(supported);
    const switching = variant ? changeQuestion(supported, variant) : { ...supported, step: 'guided' };
    const assessment = details('answer-request', variant ? 'try-another' : 'continue');
    return { session: switching, paragraphs: [assessment.modelAnswer, variant ? fullQuestion(topic, switching, language) : extraCopy[language][0]],
      assessment, help: kind, checkpoint: true };
  }
  const assistance = ({ hint: 'hint', simpler: 'explanation', example: 'explanation', repeat: 'explanation', 'dont-know': 'worked-example' })[kind];
  const coached = assistance ? withAssistance(session, assistance) : session;
  const assessment = details('clarification-request', 'retry', coached);
  if (kind === 'clarify') return { ...clarifyAnswer(topic, coached, language), help: kind, clarification: true, assessment };
  const explanation = {
    hint: copy.hint,
    simpler: copy.simpler,
    example: copy.alternative,
    repeat: session.step === 'adapt' ? copy.alternative : copy.introduction,
    'dont-know': copy.alternative,
  }[kind];
  return {
    session: coached, paragraphs: [explanation, ...assessmentPrompt(topic, coached, language)].filter(Boolean),
    help: kind, assessment, checkpoint: Boolean(assistance),
  };
}

export function advanceLesson(session, input, language, requestedCommand) {
  const topic = getTopic(session.topicId);
  const copy = topic.languages[language];
  const common = defaultTopic.languages[language];
  const command = requestedCommand || conversationCommand(input);
  const waiting = session.step === 'listen' || session.step === 'confirm';

  if (!input.trim()) return { session, paragraphs: [] };

  if (['pause', 'stop', 'topics'].includes(command) || command === 'resume'
    && (normalizeSpeech(input) === 'resume listening' || !session.revision && session.step !== 'paused')) {
    return { session, paragraphs: [common[command]], control: command };
  }

  const selection = resolveTopicRequest(input);
  if (selection.kind === 'ambiguous') {
    return { session, paragraphs: [voiceCopy[language].chooseTopic], clarification: true, reviewRecommended: true };
  }
  if (selection.kind === 'topic' && (waiting || session.step === 'complete' && !session.revision || selection.topic !== topic)) {
    return beginLesson(selection.topic, language, command === 'simpler');
  }
  const normalized = normalizeSpeech(input);
  const assessing = ['test', 'adapt'].includes(session.step);
  const contextualCommand = command || (asksAboutQuestion(normalized) ? 'clarify' : null);
  if (command === 'assessment') {
    const { revision, resumeStep, ...current } = session;
    if (!assessing && session.step !== 'paused' && session.step !== 'guided') return beginLesson(topic, language);
    if (session.step === 'guided') return helpReply(current, topic, language, 'continue', input);
    const resumed = resumeStep ? { ...current, step: resumeStep } : current;
    return { session: resumed, paragraphs: assessmentPrompt(topic, resumed, language), checkpoint: true };
  }
  if (Object.hasOwn(courtesies[language], command)) {
    const next = session.revision ? reviewRevision(session, topic, input, language, 'repeat-question')
      : assessing ? { session, paragraphs: [displayedQuestion(topic, session, language)] }
        : session.step === 'paused' ? helpReply(session, topic, language, null, input)
          : { session, paragraphs: [waiting ? common.askTopic : common.finished] };
    return { ...next, paragraphs: [courtesies[language][command], ...next.paragraphs] };
  }
  if (session.revision) {
    if (selection.kind === 'unsupported' && !contextualCommand) {
      return { session, paragraphs: [voiceCopy[language].scope, ...describeRevision(topic, session.revision, language)],
        clarification: true, reviewRecommended: true };
    }
    const action = contextualCommand || (selection.kind === 'topic' ? 'repeat-question' : /[?？]\s*$/u.test(input) ? 'clarify' : null);
    return reviewRevision(session, topic, input, language, action);
  }
  if (session.step === 'paused' && command === 'resume') return helpReply(session, topic, language, 'continue', input);
  if (command || selection.kind === 'topic' || (!waiting && topic === defaultTopic && requestsExplanation(normalizeSpeech(input)))) {
    return helpReply(session, topic, language, command || 'repeat', input);
  }

  if (['test', 'adapt'].includes(session.step) && asksAboutQuestion(normalized)) {
    return helpReply(session, topic, language, 'clarify', input);
  }
  const legacyIntent = detectTopicIntent(normalized);
  if (topic !== defaultTopic && legacyIntent === 'teach' && !isLessonStart(normalized)
    && (waiting || selection.kind === 'unsupported' || requestsExplanation(normalized))) {
    return beginLesson(defaultTopic, language, command === 'simpler');
  }
  if (selection.kind === 'unsupported' && !['teach', 'clarify', 'incomplete'].includes(legacyIntent)) {
    const inCheck = ['test', 'adapt'].includes(session.step);
    return { session, paragraphs: [voiceCopy[language].scope], control: inCheck ? undefined : 'topics', reviewRecommended: true,
      assessment: inCheck ? assessmentDetails(topic, session, input, { status: 'unrelated' }, language, session.evidence || [], 'retry') : undefined };
  }
  if (session.step === 'complete') return legacyIntent === 'teach' ? beginLesson(topic, language) : { session, paragraphs: [common.finished] };
  if (session.step === 'paused' || session.step === 'guided') return helpReply(session, topic, language, null, input);

  if (waiting) {
    const intent = legacyIntent;
    const confirmation = session.step === 'confirm' ? topicConfirmation(input) : null;
    if (intent === 'teach' || confirmation === 'yes') return beginLesson(topic, language);
    if (intent === 'clarify') {
      return { session: { ...session, step: 'confirm' }, paragraphs: [common.confirmTopic], clarification: true };
    }
    if (intent === 'incomplete' || confirmation === 'no') {
      return { session: { ...session, step: 'listen' }, paragraphs: [common.askTopic], clarification: true };
    }
    return { session: session.step === 'listen' ? session : { ...session, step: 'listen' }, paragraphs: [voiceCopy[language].scope], reviewRecommended: true };
  }

  const rubric = rubricFor(topic, session);
  const extra = extraCopy[language];
  const current = questionVariant(session);
  if (session.revealed?.includes(current) || repeatedModel(topic, session, input)) {
    const ownWords = assessmentDetails(topic, session, input, { status: 'guided' }, language, session.evidence || [], 'retry');
    const next = session.revealed?.includes(current) && unseenQuestion(session);
    if (next) {
      const switched = changeQuestion(session, next);
      return { session: switched, paragraphs: [extra[4], fullQuestion(topic, switched, language)], assessment: ownWords, checkpoint: true };
    }
    if (session.revealed?.includes(current)) {
      return { session: { ...session, step: 'guided' }, paragraphs: [extra[0]],
        assessment: { ...ownWords, nextAction: 'continue' }, checkpoint: true };
    }
    return { session, paragraphs: [extra[4], displayedQuestion(topic, session, language)], assessment: ownWords };
  }
  let assessment = evaluateAnswer(input, rubric, session.evidence || []);
  if (assessment.clarifyClaims) {
    const pending = { ...session, evidence: [], recovery: 1 };
    return {
      session: pending, paragraphs: [focusedQuestion(topic, pending, language)],
      assessment: assessmentDetails(topic, session, input, assessment, language, [], 'clarify'),
      clarification: true, checkpoint: true,
    };
  }
  if (assessment.status === 'uncertain' && topic.id === 'heredity' && current === 'initial'
    && !session.recovery && !session.evidence?.length && topicConfirmation(input)) {
    const concept = 'recessive-allele-can-pass';
    assessment = topicConfirmation(input) === 'yes' ? { ...assessment, status: 'partial', correct: [concept] }
      : { ...assessment, status: 'incorrect', incorrect: [concept] };
  }
  if (assessment.status === 'uncertain' && (session.recovery || session.evidence?.length)) {
    const focused = missingConcept(topic, session)?.id;
    const answer = yesNoConcepts.has(focused) && topicConfirmation(input);
    if (answer) {
      assessment = answer === 'yes'
        ? { ...assessment, status: 'partial', correct: [focused] }
        : { ...assessment, status: 'incorrect', incorrect: [focused] };
    }
    if (focused === 'net-force-changes-motion' && /^(?:(?:zero|no|balanced) (?:net )?force|कुल बल शून्य|संतुलित बल)$/u.test(normalized)) {
      assessment = { ...assessment, status: 'incorrect', incorrect: [focused] };
    }
  }
  if ((session.recovery || session.evidence?.length) && missingConcept(topic, session)?.id === 'constant-resistance'
    && /^(?:same|unchanged|constant|fixed|wahi|वही|स्थिर)$/u.test(normalized)) {
    assessment = { ...assessment, status: 'partial', correct: ['constant-resistance'], incorrect: [], misconception: null };
  }
  const supported = new Set(rubric.concepts.map(({ id }) => id));
  const conflicts = [...new Set([...(assessment.conflicts || []),
    ...assessment.incorrect.filter((id) => session.evidence?.includes(id))])];
  if (conflicts.length) {
    const disputed = [...new Set([...(session.disputed || []), ...conflicts])];
    const retained = (session.evidence || []).filter((id) => supported.has(id) && !assessment.incorrect.includes(id));
    const pending = { ...session, evidence: retained, disputed, recovery: 1 };
    const withheld = { ...assessment, conflicts, correct: [], misconception: null };
    return {
      session: pending, paragraphs: [extra[3], focusedQuestion(topic, pending, language)],
      assessment: assessmentDetails(topic, session, input, withheld, language, retained, 'clarify'),
      clarification: true, checkpoint: true,
    };
  }
  const evidence = [...new Set([...(session.evidence || []), ...assessment.correct])]
    .filter((id) => supported.has(id) && !assessment.incorrect.includes(id));
  const { recovery, assistance, questionVariant: variant, revealed, familiar, disputed, ...completedState } = session;
  const checked = { ...session };
  delete checked.recovery;
  delete checked.disputed;
  const remaining = disputed?.filter((id) => !assessment.correct.includes(id));
  if (remaining?.length) checked.disputed = remaining;

  if (assessment.status === 'incorrect') {
    const mistake = rubric.misconceptions.find(({ id }) => id === assessment.misconception);
    const feedback = mistake && (current === 'reassessment' && mistake.retry ? copy[mistake.retry] : copy[mistake.id]);
    const alternate = current === 'initial' && unseenQuestion(session);
    const next = alternate ? changeQuestion(checked, alternate) : { ...checked, step: 'adapt', questionVariant: current, evidence };
    return {
      session: withAssistance({ ...next, adapted: true }, 'reteaching'),
      paragraphs: [feedback, session.adapted && feedback ? null : copy.alternative,
        displayedQuestion(topic, next, language)].filter(Boolean),
      assessment: assessmentDetails(topic, session, input, assessment, language, evidence),
    };
  }

  if (assessment.status !== 'uncertain' && evidence.length === rubric.concepts.length) {
    const correct = { ...assessment, status: 'correct' };
    const revision = startRevision({ ...completedState, step: 'complete', evidence: null }, topic, language);
    return {
      ...revision,
      paragraphs: [copy.complete, ...revision.paragraphs],
      assessment: assessmentDetails(topic, session, input, correct, language, evidence),
      completed: topic.id,
    };
  }

  if (assessment.status === 'uncertain') {
    const reply = clarifyAnswer(topic, session, language);
    const inertia = assessment.additional?.includes('zero-force-not-zero-motion');
    return { ...reply, paragraphs: inertia ? [extra[2], ...reply.paragraphs] : reply.paragraphs, clarification: true,
      assessment: assessmentDetails(topic, session, input, assessment.additional?.length ? { ...assessment, status: 'partial' } : assessment, language, evidence) };
  }

  return {
    session: { ...checked, evidence },
    paragraphs: assessmentPrompt(topic, session, language, evidence),
    clarification: true,
    assessment: assessmentDetails(topic, session, input, assessment, language, evidence),
  };
}
