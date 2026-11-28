import { isScored } from './check.js';
import { getTopic, topics } from './topics.js';
import { rubricFor } from './coaching.js';
import { revisionCheckpoint } from './revision-practice.js';

const storageKey = 'edumate-voice.progress.v1';
export const learningStorageKey = 'edumate-voice.learning.v2';
const logLimit = 40;

export function readProgress(storage) {
  try {
    const progress = JSON.parse(storage.getItem(storageKey));
    if (Array.isArray(progress) && progress.every((id) => typeof id === 'string')) {
      return new Set(progress);
    }
  } catch {
    // Storage may be blocked or contain data from an earlier run.
  }
  return new Set();
}

export function saveProgress(storage, completed) {
  try {
    const merged = new Set([...readProgress(storage), ...completed]);
    storage.setItem(storageKey, JSON.stringify([...merged]));
    return true;
  } catch {
    return false;
  }
}

const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
const strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
const studySteps = ['test', 'adapt', 'complete', 'paused', 'guided'];
const questionVariants = ['initial', 'reassessment', 'transfer'];
const assistanceKinds = ['hint', 'explanation', 'worked-example', 'model-answer', 'reteaching'];
const knownAssistance = (value) => strings(value).filter((kind) => assistanceKinds.includes(kind));
const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function emptyLearning(completed = []) {
  return { version: 2, completed, lessons: {}, recent: [], lastLesson: null };
}

function readCheckpoint(value) {
  if (!isRecord(value) || !topics.some(({ id }) => id === value.topicId) || !studySteps.includes(value.step)) return null;
  const checkpoint = { topicId: value.topicId, step: value.step, adapted: value.step === 'adapt' || value.adapted === true,
    evidence: strings(value.evidence) };
  if (value.step === 'paused') checkpoint.resumeStep = value.resumeStep === 'adapt' ? 'adapt' : 'test';
  if (questionVariants.includes(value.questionVariant)) checkpoint.questionVariant = value.questionVariant;
  if (Array.isArray(value.assistance)) checkpoint.assistance = knownAssistance(value.assistance);
  if (Array.isArray(value.revealed)) checkpoint.revealed = [...new Set(strings(value.revealed).filter((variant) => questionVariants.includes(variant)))];
  if (value.familiar === true) checkpoint.familiar = true;
  if (Number.isInteger(value.recovery) && value.recovery >= 1 && value.recovery <= 4) checkpoint.recovery = value.recovery;
  if (value.evaluated === true) checkpoint.evaluated = true;
  if (value.reassessed === true) checkpoint.reassessed = true;
  const revision = revisionCheckpoint(value.revision, value.topicId);
  if (revision) checkpoint.revision = revision;
  const concepts = new Set(rubricFor(getTopic(value.topicId), checkpoint).concepts.map(({ id }) => id));
  const disputed = [...new Set(strings(value.disputed).filter((id) => concepts.has(id)))];
  if (disputed.length) checkpoint.disputed = disputed;
  checkpoint.evidence = [...new Set(checkpoint.evidence.filter((id) => concepts.has(id) && !disputed.includes(id)))];
  return checkpoint;
}

export function readLearning(storage, fallback) {
  const empty = emptyLearning([...readProgress(storage)]);
  try {
    const saved = JSON.parse(storage.getItem(learningStorageKey));
    if (saved?.version !== 2 || !isRecord(saved.lessons)) return empty;
    return {
      ...empty,
      completed: [...new Set([...(saved.legacyCleared === true ? [] : empty.completed), ...strings(saved.completed)])],
      lessons: saved.lessons,
      recent: Array.isArray(saved.recent) ? saved.recent.filter(isRecord).slice(-logLimit) : [],
      lastLesson: readCheckpoint(saved.lastLesson),
      legacyCleared: saved.legacyCleared === true,
    };
  } catch {
    return fallback || empty;
  }
}

export function recordLearning(model, topic, result, at = Date.now()) {
  const assessment = result.assessment;
  const academic = isScored(assessment);
  const hint = ['hint', 'dont-know'].includes(result.help);
  const reveal = assessment?.classification === 'answer-request';
  const guided = result.session?.step === 'guided' && Boolean(result.checkpoint);
  const started = Boolean(result.started);
  const evaluated = academic || ['uncertain', 'contradictory'].includes(assessment?.classification) && Boolean(result.checkpoint);
  if (!evaluated && !hint && !reveal && !result.completed && !started && !result.checkpoint) return model;

  const prior = model.lessons[topic.id];
  const attempts = Array.isArray(prior?.attempts) ? [...prior.attempts] : [];
  if (academic) {
    const { status, stage, correct, incorrect, misconception } = assessment;
    const attempt = { status, stage, correct: strings(correct), incorrect: strings(incorrect), misconception, at };
    if (assessment.questionId) attempt.questionId = assessment.questionId;
    if (assessment.conflicts?.length) attempt.conflicts = strings(assessment.conflicts);
    if (Array.isArray(assessment.assistance)) attempt.assistance = knownAssistance(assessment.assistance);
    if (assessment.answerAlreadySeen) attempt.answerAlreadySeen = true;
    if (result.completed) attempt.completed = true;
    if (assessment.demonstrated) attempt.demonstrated = strings(assessment.demonstrated);
    attempts.push(attempt);
  }

  const priorCheckpoint = started ? null : prior?.checkpoint || (model.lastLesson?.topicId === topic.id && model.lastLesson);
  const checkpoint = result.session && readCheckpoint({
    ...result.session, topicId: topic.id,
    evaluated: evaluated || priorCheckpoint?.evaluated,
    reassessed: assessment?.stage === 'reassessment' && evaluated || priorCheckpoint?.reassessed,
  });
  const lesson = {
    attempts,
    started: true,
    checkpoint: checkpoint || prior?.checkpoint || null,
    hintsRequested: count(prior?.hintsRequested) + Number(hint),
    answersRevealed: count(prior?.answersRevealed) + Number(reveal),
    guidedRounds: count(prior?.guidedRounds) + Number(guided),
    revision: topic.revision || Object.fromEntries(Object.entries(topic.languages)
      .map(([language, copy]) => [language, copy.revision])),
  };
  return {
    ...model,
    completed: result.completed ? [...new Set([...model.completed, topic.id])] : model.completed,
    lessons: { ...model.lessons, [topic.id]: lesson },
    lastLesson: checkpoint || model.lastLesson,
    recent: academic || hint || reveal || started || result.session?.step === 'paused' || guided ? [...(model.recent || []), {
      topicId: topic.id, at, type: result.completed ? 'completed' : guided ? 'guided' : reveal ? 'reveal' : hint ? 'hint' : academic ? 'assessment'
        : started ? 'started' : result.session.step,
      stage: assessment?.stage, status: academic ? assessment.status : undefined,
    }].slice(-logLimit) : model.recent,
  };
}

export function checkpointFor(learning, topicId) {
  const checkpoint = readCheckpoint(learning.lessons[topicId]?.checkpoint);
  return checkpoint?.topicId === topicId ? checkpoint : learning.lastLesson?.topicId === topicId ? learning.lastLesson : null;
}

export function resetLearning(storage, confirmed) {
  if (confirmed !== true) return null;
  const model = { ...emptyLearning(), legacyCleared: true };
  const stored = saveLearning(storage, model);
  if (stored) {
    try {
      storage.removeItem(storageKey);
    } catch {
      // The saved reset still suppresses legacy completion IDs.
    }
  }
  return { model, stored };
}

export function saveLearning(storage, model) {
  try {
    storage.setItem(learningStorageKey, JSON.stringify(model));
    return true;
  } catch {
    return false;
  }
}
