import { buildPassport, topicRevision } from './passport.js';
import { getTopic, topics } from './topics.js';
import { interfaceCopy } from './ui-copy.js';
import { voiceCopy } from './voice-copy.js';
import { conceptLabel } from './concept-copy.js';
import { revisionLabels } from './revision-practice.js';

const subjectSymbols = { physics: '↔', chemistry: 'pH', biology: '✳', math: '△' };
export const misconceptionNames = {
  heavier: 'Heavier objects exert more force in a pair',
  direction: 'Both forces point in the same direction',
  sameObject: 'Both forces act on one object',
  'natural-stop': 'Motion stops on its own',
  'heavier-accelerates-more': 'More mass means more acceleration for the same force',
  'heavier-falls-faster': 'Heavier objects fall faster without air resistance',
  'current-stays-same': 'Current stays the same when voltage rises',
  'low-ph-is-basic': 'A low pH is basic',
  'physical-change-only': 'Fizzing is only a physical change',
  'neutron-identifies-element': 'The neutron count identifies the element',
  'food-from-soil': 'Plants take ready-made food from soil',
  'inputs-vs-enablers': 'Light and chlorophyll are confused with raw materials',
  'breathing-only': 'Respiration happens only when breathing',
  'membrane-lets-everything-in': 'The membrane lets every substance through',
  'recessive-disappears': 'A recessive allele disappears',
  'changes-one-side-only': 'Only one side of an equation needs to change',
  'only-one-factor-can-be-zero': 'A quadratic has only one root or both factors must be zero together',
  'adds-lengths-directly': 'Add the legs to find the hypotenuse',
};
const dates = Object.fromEntries(['en', 'hi', 'hinglish'].map((language) => [
  language, new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' }),
]));
const metricLabels = {
  en: ['Topics started', 'Independent correct', 'Correct with help', 'Correct after a hint', 'Partial answers', 'Incorrect answers', 'Hints used', 'Answers revealed', 'Guided rounds'],
  hi: ['शुरू किए गए विषय', 'बिना मदद सही', 'मदद के साथ सही', 'संकेत के बाद सही', 'आंशिक जवाब', 'गलत जवाब', 'लिए गए संकेत', 'दिखाए गए जवाब', 'मार्गदर्शित अभ्यास'],
  hinglish: ['Topics shuru hue', 'Bina help sahi', 'Help ke saath sahi', 'Hint ke baad sahi', 'Aadhe sahi jawab', 'Galat jawab', 'Hints use hue', 'Dikhaye gaye jawab', 'Guided rounds'],
};
const topicLabels = {
  en: ['Not started', 'Started', 'In progress', 'Paused', 'Guided practice', 'Completed', 'Needs revision', 'Continue', 'Topics started'],
  hi: ['शुरू नहीं', 'शुरू किया', 'जारी है', 'रुका है', 'मार्गदर्शित अभ्यास', 'पूरा', 'दोहराएँ', 'जारी रखें', 'विषय शुरू किए'],
  hinglish: ['Shuru nahi hua', 'Shuru kiya', 'Chal raha hai', 'Pause hai', 'Guided practice', 'Poora', 'Revise karo', 'Continue', 'topics shuru hue'],
};

export function practiceStatus(state, language) {
  const labels = topicLabels[language];
  const primary = state.step === 'paused' ? 3 : state.step === 'guided' ? 4 : state.step && state.step !== 'complete' ? 2
    : state.completed ? 5 : state.started ? 1 : 0;
  return [...new Set([labels[primary], state.completed && labels[5], state.needsRevision && labels[6],
    revisionLabels[language][state.revision]].filter(Boolean))].join(' · ');
}

export function createStudySurfaces(document, { browse, revise, openTopic }) {
  const byId = (id) => document.querySelector('#' + id);

  function node(tag, content, className) {
    const element = document.createElement(tag);
    if (content) element.textContent = content;
    if (className) element.className = className;
    return element;
  }

  function list(parent, items, empty, render) {
    parent.replaceChildren();
    if (!items.length) {
      parent.append(node('p', empty, 'empty-copy'));
      return;
    }
    const rows = node('ul', null, 'passport-list');
    for (const item of items) rows.append(render(item));
    parent.append(rows);
  }

  function row(title, description, action, status, actionLabel) {
    const item = node('li', null, 'passport-row');
    const body = node('div');
    body.append(node('strong', title));
    if (description) body.append(node('p', description));
    if (status) body.append(node('span', status, 'evidence-status'));
    item.append(body);
    if (action) {
      const button = node('button', actionLabel, 'quiet-button');
      button.type = 'button';
      button.setAttribute('aria-label', actionLabel + ' · ' + title);
      button.addEventListener('click', action);
      item.append(button);
    }
    return item;
  }

  return (learning, language) => {
    const summary = buildPassport(learning);
    const labels = interfaceCopy(language);
    const subjectNames = voiceCopy[language].subjectNames;
    const { completed, total, first, reassessments, recommendation, lastLesson } = summary;
    const statusWords = topicLabels[language];
    const title = (topicId) => getTopic(topicId).languages[language].title;
    const practice = recommendation && topicRevision(getTopic(recommendation.topicId), language, recommendation.misconception);
    const reading = (topicId) => {
      const element = node('strong', title(topicId));
      element.lang = getTopic(topicId).languages[language].htmlLang;
      return element;
    };

    const continuation = byId('home-continue-copy');
    continuation.replaceChildren();
    continuation.append(lastLesson ? reading(lastLesson.topicId) : node('span', labels.continuedEmpty));
    if (lastLesson?.revision) continuation.append(node('span', ' · ' + revisionLabels[language][lastLesson.revision.phase]));
    byId('home-continue').hidden = !lastLesson;
    byId('home-progress').textContent = completed + ' / ' + total;
    byId('home-practice').textContent = summary.started + ' / ' + total + ' · ' + statusWords[8];

    for (const surface of ['home', 'passport']) {
      const suggestion = byId(surface + '-revision-copy');
      suggestion.replaceChildren();
      if (recommendation) {
        suggestion.append(reading(recommendation.topicId));
        const detail = node('span', practice, 'revision-detail');
        detail.lang = getTopic(recommendation.topicId).languages[language].htmlLang;
        suggestion.append(detail);
      } else {
        suggestion.append(node('span', labels.revisionEmpty));
      }
      byId(surface + '-revision').hidden = !recommendation;
    }

    const subjects = byId('home-subjects');
    subjects.replaceChildren();
    for (const [key, counts] of Object.entries(summary.subjects)) {
      const button = node('button', null, 'subject-tile');
      button.type = 'button';
      const symbol = node('span', subjectSymbols[key], 'subject-symbol');
      symbol.dataset.subject = key;
      symbol.setAttribute('aria-hidden', 'true');
      const body = node('span', null, 'subject-tile-label');
      body.append(node('strong', subjectNames[key]));
      body.append(node('small', labels.lessonCount(counts.total)));
      const arrow = node('span', '↗', 'subject-arrow');
      arrow.setAttribute('aria-hidden', 'true');
      button.append(symbol);
      button.append(body);
      button.append(arrow);
      button.addEventListener('click', () => browse(key));
      subjects.append(button);
    }

    byId('passport-completed').textContent = completed + ' / ' + total;
    byId('passport-first').textContent = first.rate === null ? '—' : first.rate + '%';
    byId('passport-first-detail').textContent = first.total
      ? labels.firstDetail(first.correct, first.total) : labels.firstRecorded;
    byId('passport-reassessed').textContent = reassessments.passed;
    byId('passport-reassessed-detail').textContent = ['correct', 'partial', 'incorrect']
      .map((outcome) => reassessments[outcome] + ' ' + labels[outcome]).join(' · ');
    const metrics = byId('passport-check-metrics');
    const { independent, assisted, afterHint, partial, incorrect, hints, reveals } = summary.checks;
    metrics.replaceChildren();
    [summary.started, independent, assisted, afterHint, partial, incorrect, hints, reveals, summary.guidedRounds].forEach((value, index) => {
      const entry = node('div');
      entry.append(node('dt', metricLabels[language][index]), node('dd', String(value)));
      metrics.append(entry);
    });

    const breakdown = byId('passport-subjects');
    breakdown.replaceChildren();
    for (const [key, counts] of Object.entries(summary.subjects)) {
      const subject = node('div', null, 'subject-progress');
      const header = node('div');
      header.append(node('strong', subjectNames[key]));
      header.append(node('span', counts.complete + ' / ' + counts.total));
      const progress = node('progress');
      progress.max = counts.total;
      progress.value = counts.complete;
      progress.setAttribute('aria-label', subjectNames[key] + ' · ' + labels.checks);
      subject.append(header);
      subject.append(progress);
      breakdown.append(subject);
    }

    const revisiting = summary.misconceptions.filter(({ resolved }) => !resolved).length;
    byId('passport-misconception-count').textContent = summary.misconceptions.length
      ? summary.misconceptions.length + ' ' + labels.identified + ' · '
        + (summary.misconceptions.length - revisiting) + ' ' + labels.resolvedCount : '';
    list(byId('passport-mistakes'), summary.misconceptions,
      labels.misconceptionEmpty, ({ topicId, id, resolved, times }) =>
        row((language === 'en' ? misconceptionNames[id] : getTopic(topicId).languages[language][id]) || title(topicId),
          title(topicId) + ' · ' + labels.occurrences(times),
          () => revise({ topicId, misconception: id, reason: resolved ? 'reinforce' : 'unresolved' }),
          resolved ? labels.resolved : labels.needsPractice, labels.revisit));
    list(byId('passport-concepts'), summary.concepts,
      completed || revisiting ? labels.noConcepts : labels.conceptEmpty,
      ({ topicId, id }) => row(conceptLabel(id, language) || title(topicId),
        title(topicId), () => revise({ topicId, reason: 'concept' }), null, labels.revisit));
    list(byId('passport-topics'), topics.filter(({ id }) => summary.topicStates[id].started), labels.continuedEmpty, ({ id }) => {
      const state = summary.topicStates[id];
      const evidence = state.demonstrated.map((concept) => conceptLabel(concept, language))
        .filter(Boolean).join(' · ');
      return row(title(id), evidence, () => openTopic(getTopic(id)), practiceStatus(state, language),
        state.step && state.step !== 'complete' ? statusWords[7] : labels.revisit);
    });
    list(byId('passport-activity'), summary.recent,
      completed || first.total ? labels.earlierActivity : labels.activityEmpty,
      ({ topicId, type, at, status, stage }) => {
        const dated = Number.isFinite(at) && Math.abs(at) <= 8.64e15 ? dates[language].format(new Date(at)) : '';
        const outcome = ['correct', 'partial', 'incorrect'].includes(status) && type === 'assessment'
          ? labels.stages[stage === 'reassessment' ? 'adapt' : 'test'].split(' · ')[0] + ' · ' + labels[status] : '';
        return row(({ reveal: metricLabels[language][7], paused: statusWords[3], guided: statusWords[4] })[type]
          || labels.activityTypes[type] || labels.recent,
          [title(topicId), outcome, dated].filter(Boolean).join(' · '));
      });
    return summary;
  };
}
