import { normalizeSpeech } from './language.js';
import { buildPassport, topicRevision } from './passport.js';
import { defaultTopic, getTopic, topics } from './topics.js';
import { assessmentPrompt } from './coaching.js';
import { advanceLesson } from './engine.js';
import { describeRevision, revisionLabels, startRevision } from './revision-practice.js';
import { checkpointFor } from './progress.js';

const patterns = {
  study: /^(?:what should i study(?: today| next)?|what should i revise(?: today| next)?|what (?:can|do) i revise next|what to (?:study|revise)(?: next| today)?|aaj (?:main )?kya (?:padhu|padhun|revise karu|revise karun)|आज (?:मैं )?क्या (?:पढ़ूँ|पढ़ूं|पढ़ना चाहिए|दोहराऊँ|दोहराऊं)|अब क्या (?:पढ़ूँ|पढ़ूं|दोहराऊँ|दोहराऊं))$/u,
  weak: /^(?:which topics am i weak in|what (?:topics|concepts) (?:do i need to revise|need revision)|mere (?:weak topics|kamzor topics)(?: batao)?|main kin topics mein kamzor hoon|मैं किन विषयों में कमज़ोर हूँ|मैं किन विषयों में कमजोर हूं|मेरे कमज़ोर विषय बताओ|कौन से विषय दोहराऊँ)$/u,
  mistakes: /^(?:help me revise my mistakes|revise my mistakes|help me with my mistakes|meri (?:galtiyan|galtiyaan) revise karao|meri mistakes revise karao|मेरी गलतियाँ दोहराने में मदद करो|मेरी गलतियां समझाओ|मेरी गलतियाँ समझाओ)$/u,
  continue: /^(?:continue my previous lesson|continue my last lesson|continue lesson|pichla lesson (?:jaari rakho|continue karo)|pichhla lesson continue karo|पिछला पाठ (?:जारी रखो|जारी रखें|शुरू करो))$/u,
  progress: /^(?:show my progress|show progress|open (?:my |the )?(?:learning )?passport|mera progress dikhao|meri progress dikhao|मेरी प्रगति दिखाओ|मेरा लर्निंग पासपोर्ट खोलो)$/u,
  learned: /^(?:what have i learned|what did i learn|maine kya (?:seekha|sikha) hai|maine kya (?:seekha|sikha)|मैंने क्या सीखा(?: है)?)$/u,
  revision: /^(?:start (?:a )?revision session|start revision|begin revision|revision shuru karo|revision session shuru karo|दोहराना शुरू करो|दोहराई शुरू करो|पुनरावृत्ति शुरू करो)$/u,
  home: /^(?:go home|open home|home kholo|होम खोलो)$/u,
  explore: /^(?:explore topics|open topic library|topic library kholo|विषय सूची खोलो)$/u,
  tutor: /^(?:open (?:voice )?tutor|tutor kholo|ट्यूटर खोलो)$/u,
};

const copy = {
  en: {
    empty: 'There are no completed checks yet. You can start with Newton’s Third Law or choose any topic.',
    noPrevious: 'There is no saved lesson to continue. Choose a topic or say its name.',
    noWeak: 'Your recorded checks show no unresolved concepts.',
    noChecks: 'Once you answer a lesson check, I can suggest what to revisit.',
    weak: (names) => `Based on your checks, revisit ${names}.`,
    completed: (names) => `You’ve completed the understanding checks for ${names}.`,
    progress: (done, total) => `You’ve completed ${done} of ${total} lesson checks.`,
    plan: (title, practice, reason) => reason === 'continue' ? `Continue ${title}. ${practice}` : `Try revising ${title}. ${practice}`,
    revise: (title) => `Let’s practise ${title} again.`,
    home: 'Here’s Home.', explore: 'Here’s the topic library.', tutor: 'Here’s the voice tutor.',
  },
  hi: {
    empty: 'अभी कोई समझ जाँच पूरी नहीं हुई है। न्यूटन के तीसरे नियम से शुरू करें या कोई विषय चुनें।',
    noPrevious: 'जारी रखने के लिए कोई पिछला पाठ नहीं मिला। विषय चुनें या उसका नाम बोलें।',
    noWeak: 'अभी आपकी जाँच में कोई अधूरा विचार दर्ज नहीं है।',
    noChecks: 'जब आप समझ जाँच का जवाब देंगे, मैं बता सकूँगा कि क्या दोहराएँ।',
    weak: (names) => `आपकी समझ जाँच के आधार पर इन विषयों को दोहराएँ। ${names}।`,
    completed: (names) => `आपने इन विषयों की समझ जाँच पूरी की है। ${names}।`,
    progress: (done, total) => `आपने ${total} में से ${done} पाठों की समझ जाँच पूरी की है।`,
    plan: (title, practice, reason) => reason === 'continue' ? `पिछला पाठ जारी रखें। ${title}। ${practice}` : `इसे दोहराएँ। ${title}। ${practice}`,
    revise: (title) => `चलें, ${title} का फिर से अभ्यास करें।`,
    home: 'यह रहा होम पेज।', explore: 'यह रही विषय सूची।', tutor: 'ट्यूटर खुल गया है।',
  },
  hinglish: {
    empty: 'Abhi koi understanding check complete nahi hua. Newton ka teesra law ya koi aur topic try karo.',
    noPrevious: 'Continue karne ke liye saved lesson nahi hai. Topic bolo ya chuno.',
    noWeak: 'Aapke checks mein abhi koi unresolved concept nahi hai.',
    noChecks: 'Ek lesson check do, phir main revision suggest kar sakta hoon.',
    weak: (names) => `Aapke checks ke hisaab se ye topics revise karo. ${names}.`,
    completed: (names) => `Aapne in topics ke understanding checks complete kiye hain. ${names}.`,
    progress: (done, total) => `Aapne ${total} mein se ${done} lesson checks complete kiye hain.`,
    plan: (title, practice, reason) => reason === 'continue' ? `${title} continue karo. ${practice}` : `${title} revise karo. ${practice}`,
    revise: (title) => `Chalo ${title} dobara practise karte hain.`,
    home: 'Yeh raha Home.', explore: 'Yeh rahi topic library.', tutor: 'Yeh raha voice tutor.',
  },
};

export function personalizedCommand(text) {
  const normalized = normalizeSpeech(text).replace(/^(?:please |kripya |कृपया )/u, '').replace(/ please$/u, '');
  return Object.keys(patterns).find((key) => patterns[key].test(normalized)) || null;
}

function topicSession(topic, step, evidence = null) {
  return {
    step, adapted: step === 'adapt', evidence,
    ...(topic === defaultTopic ? {} : { topicId: topic.id }),
  };
}

export function resumeLesson(topic, checkpoint, language) {
  const { evaluated, reassessed, topicId, ...state } = checkpoint;
  const session = { ...state, ...(topic === defaultTopic ? {} : { topicId }) };
  const reply = session.revision
    ? session.revision.phase === 'paused' ? startRevision(session, topic, language, session.revision.task)
      : { session, paragraphs: session.revision.phase === 'done' ? [revisionLabels[language].next]
        : describeRevision(topic, session.revision, language) }
    : session.step === 'paused' || session.step === 'guided'
    ? advanceLesson(session, 'Continue learning', language, 'continue')
    : { session, paragraphs: assessmentPrompt(topic, session, language) };
  return { ...reply, route: 'tutor', resumed: true, checkpoint: true };
}

export function personalizedTurn(command, learning, session, language, recommendation) {
  const passport = buildPassport(learning);
  const words = copy[language];
  const suggested = recommendation || passport.recommendation;
  const title = (id) => getTopic(id).languages[language].title;
  const plan = suggested && words.plan(title(suggested.topicId),
    topicRevision(getTopic(suggested.topicId), language, suggested.misconception), suggested.reason);
  const startPrompt = {
    en: 'Say “start revision” to work through the suggestion.',
    hi: 'सुझाव पर अभ्यास के लिए “दोहराना शुरू करो” कहें।',
    hinglish: 'Suggestion par practice ke liye “revision shuru karo” bolo.',
  }[language];
  const respond = (text, route) => ({ session, paragraphs: [text], route });

  if (command === 'continue') {
    const checkpoint = passport.lastLesson;
    if (!checkpoint) return respond(words.noPrevious, 'explore');
    const topic = getTopic(checkpoint.topicId);
    if (checkpoint.revision || checkpoint.step !== 'complete') return resumeLesson(topic, checkpoint, language);
    const resumed = topicSession(topic, 'test');
    return {
      session: resumed, route: 'tutor', started: true,
      paragraphs: [
        ...(checkpoint.step === 'complete' ? [topic.languages[language].introduction] : []),
        ...assessmentPrompt(topic, resumed, language),
      ],
    };
  }
  if (command === 'mistakes' || command === 'revision') {
    if (!suggested) return respond(words.empty, 'explore');
    const topic = getTopic(suggested.topicId);
    if (suggested.reason === 'continue' && passport.lastLesson?.topicId === topic.id) {
      return resumeLesson(topic, passport.lastLesson, language);
    }
    const lesson = topic.languages[language];
    const saved = checkpointFor(learning, topic.id);
    const base = saved ? resumeLesson(topic, saved, language).session
      : topicSession(topic, learning.completed.includes(topic.id) ? 'complete' : 'adapt');
    const revision = startRevision(base, topic, language, suggested.misconception);
    return { ...revision, route: 'tutor', resumed: true,
      paragraphs: [words.revise(lesson.title), lesson[suggested.misconception] || lesson.alternative, ...revision.paragraphs] };
  }
  if (command === 'progress') return respond(words.progress(passport.completed, passport.total), 'passport');
  if (command === 'learned') {
    const names = topics.filter(({ id }) => learning.completed.includes(id)).slice(0, 4).map(({ id }) => title(id));
    return respond(names.length ? words.completed(names.join(', ')) : words.empty, 'passport');
  }
  if (command === 'weak') {
    const names = [...new Set(passport.concepts.map(({ topicId }) => title(topicId)))].slice(0, 3);
    return respond(names.length ? words.weak(names.join(', ')) : passport.first.total ? words.noWeak : words.noChecks, 'passport');
  }
  if (command === 'study') return respond(plan ? plan + ' ' + startPrompt : words.empty);
  return respond(words[command], command);
}
