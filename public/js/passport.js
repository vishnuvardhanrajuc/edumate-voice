import { topics } from './topics.js';
import { checkpointFor } from './progress.js';
export { topicRevision } from './revision-practice.js';

const knownStatus = new Set(['correct', 'partial', 'incorrect']);

function getTopicEvidence(topic, attempts, result) {
  const named = new Map();
  const concepts = new Map();
  const rules = new Map(topic.rubric.misconceptions.map((rule) => [rule.id, rule]));
  const valid = new Set(topic.rubric.concepts.map(({ id }) => id));
  const first = attempts.find((attempt) => attempt?.stage === 'initial' && !attempt.answerAlreadySeen && knownStatus.has(attempt.status));
  if (first) {
    result.first.total++;
    if (first.status === 'correct') result.first.correct++;
  }

  for (const attempt of attempts) {
    if (!attempt || attempt.answerAlreadySeen || !knownStatus.has(attempt.status)) continue;
    if (attempt.status === 'correct' && Array.isArray(attempt.assistance)) {
      if (!attempt.assistance.length) result.checks.independent++;
      else {
        result.checks.assisted++;
        if (attempt.assistance.some((kind) => kind === 'hint' || kind === 'worked-example')) result.checks.afterHint++;
      }
    }
    if (attempt.status === 'partial' || attempt.status === 'incorrect') result.checks[attempt.status]++;
    const at = Number.isFinite(attempt.at) ? attempt.at : 0;
    if (attempt.stage === 'reassessment') {
      result.reassessments[attempt.status]++;
      if (attempt.completed || attempt.status === 'correct') result.reassessments.passed++;
      const shown = Array.isArray(attempt.demonstrated) ? attempt.demonstrated : attempt.correct;
      const disputed = Array.isArray(attempt.incorrect) ? attempt.incorrect : [];
      const conflicts = Array.isArray(attempt.conflicts) && attempt.conflicts.length;
      if (!conflicts && Array.isArray(shown)) {
        for (const id of shown) if (valid.has(id) && !disputed.includes(id)) concepts.delete(id);
      }
      for (const entry of named.values()) {
        entry.pending = entry.pending.filter((id) => concepts.has(id));
        entry.resolved = entry.pending.length === 0;
      }
    }
    if (attempt.status !== 'incorrect') continue;

    const missed = Array.isArray(attempt.incorrect) ? attempt.incorrect.filter((id) => valid.has(id)) : [];
    for (const id of missed) concepts.set(id, { topicId: topic.id, id, at });
    const rule = rules.get(attempt.misconception);
    if (!rule) continue;
    for (const id of rule.concepts) concepts.set(id, { topicId: topic.id, id, at });
    const entry = named.get(rule.id);
    named.set(rule.id, { topicId: topic.id, id: rule.id, pending: rule.concepts.slice(), at,
      times: (entry?.times || 0) + 1, resolved: false });
  }
  result.misconceptions.push(...named.values());
  result.concepts.push(...concepts.values());
}

export function buildPassport(learning, catalog = topics) {
  const ids = new Set(catalog.map(({ id }) => id));
  const completed = new Set(learning.completed.filter((id) => ids.has(id)));
  const result = {
    completed: completed.size, total: catalog.length, subjects: {}, topicStates: {},
    started: 0, guidedRounds: 0, checks: { independent: 0, assisted: 0, afterHint: 0, partial: 0, incorrect: 0, hints: 0, reveals: 0 },
    first: { correct: 0, total: 0, rate: null },
    reassessments: { correct: 0, incorrect: 0, partial: 0, passed: 0 },
    misconceptions: [], concepts: [], recommendation: null,
    recent: (learning.recent || []).filter((entry) => ids.has(entry?.topicId) && Number.isFinite(entry.at)
      && entry.at > 0 && entry.at <= 8.64e15).slice(-8).reverse(),
    lastLesson: ids.has(learning.lastLesson?.topicId) ? learning.lastLesson : null,
  };
  for (const topic of catalog) {
    const subject = result.subjects[topic.subject] ||= { complete: 0, total: 0 };
    subject.total++;
    if (completed.has(topic.id)) subject.complete++;
    const lesson = learning.lessons[topic.id];
    const attempts = lesson?.attempts;
    const checkpoint = checkpointFor(learning, topic.id);
    const started = lesson?.started === true || completed.has(topic.id)
      || (Array.isArray(attempts) && attempts.some((attempt) => knownStatus.has(attempt?.status)))
      || Boolean(checkpoint) || result.recent.some((entry) => entry.topicId === topic.id);
    if (started) result.started++;
    if (Number.isSafeInteger(lesson?.hintsRequested) && lesson.hintsRequested > 0) result.checks.hints += lesson.hintsRequested;
    if (Number.isSafeInteger(lesson?.answersRevealed) && lesson.answersRevealed > 0) result.checks.reveals += lesson.answersRevealed;
    if (Number.isSafeInteger(lesson?.guidedRounds) && lesson.guidedRounds > 0) result.guidedRounds += lesson.guidedRounds;
    getTopicEvidence(topic, Array.isArray(attempts) ? attempts : [], result);
    const lastPass = Array.isArray(attempts) && attempts.findLast((attempt) => attempt?.completed && !attempt.answerAlreadySeen);
    const shown = lastPass?.demonstrated || lastPass?.correct;
    const valid = new Set(topic.rubric.concepts.map(({ id }) => id));
    result.topicStates[topic.id] = {
      started, completed: completed.has(topic.id), step: checkpoint?.step, revision: checkpoint?.revision?.phase,
      needsRevision: result.concepts.some(({ topicId }) => topicId === topic.id),
      demonstrated: checkpoint?.evidence?.length ? checkpoint.evidence
        : Array.isArray(shown) ? shown.filter((id) => valid.has(id)) : [],
    };
  }
  if (result.first.total) result.first.rate = Math.round(result.first.correct / result.first.total * 100);

  result.misconceptions.sort((a, b) => b.at - a.at);
  result.concepts.sort((a, b) => b.at - a.at);
  const unresolved = result.misconceptions.find(({ resolved }) => !resolved);
  const reinforced = result.misconceptions.find(({ resolved }) => resolved);
  const mostRecentComplete = result.recent.find(({ type, topicId }) => type === 'completed' && completed.has(topicId));
  const concept = result.concepts[0];
  if (unresolved) result.recommendation = { topicId: unresolved.topicId, misconception: unresolved.id, reason: 'unresolved' };
  else if (concept) result.recommendation = { topicId: concept.topicId, reason: 'concept' };
  else if (result.lastLesson && result.lastLesson.step !== 'complete') {
    result.recommendation = { topicId: result.lastLesson.topicId, reason: 'continue' };
  } else if (reinforced) result.recommendation = { topicId: reinforced.topicId, misconception: reinforced.id, reason: 'reinforce' };
  else if (mostRecentComplete || completed.size) {
    result.recommendation = { topicId: mostRecentComplete?.topicId || [...completed].at(-1), reason: 'practice' };
  }
  return result;
}
