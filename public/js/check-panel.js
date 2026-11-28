import { displayedQuestion } from './coaching.js';
import { conceptLabel } from './concept-copy.js';
import { misconceptionNames } from './study-surfaces.js';
import { assessmentReason } from './check.js';
import { modelAnswer } from './model-answers.js';
import { describeRevision, revisionLabels, revisionPrompt } from './revision-practice.js';

const actions = ['hint', 'answer', 'simpler', 'repeat-question', 'another', 'dont-know', 'skip', 'continue'];
const controls = {
  en: ['Hint', 'Show correct answer', 'Explain differently', 'Repeat question', 'Try another question', 'I don’t know', 'Skip for now', 'Continue learning'],
  hi: ['संकेत दो', 'सही जवाब दिखाओ', 'दूसरे तरीके से समझाओ', 'सवाल दोहराओ', 'दूसरा सवाल पूछो', 'मुझे नहीं पता', 'अभी छोड़ो', 'पढ़ाई जारी रखो'],
  hinglish: ['Hint do', 'Sahi jawab dikhao', 'Dusre tareeke se samjhao', 'Question repeat karo', 'Dusra question do', 'Mujhe nahi pata', 'Abhi skip karo', 'Learning continue karo'],
};
const copy = {
  en: ['Understanding Check', 'Your response', 'Understood', 'Still needed', 'Contradicted', 'Also recognized', 'Model answer', 'Misconception', 'Check paused', 'Question assessed'],
  hi: ['समझ जाँच', 'आपका जवाब', 'समझा गया', 'अभी बाकी', 'मेल नहीं खाता', 'सही अतिरिक्त बातें', 'नमूना जवाब', 'गलतफ़हमी', 'जाँच रुकी है', 'पूछा गया सवाल'],
  hinglish: ['Understanding Check', 'Aapka jawab', 'Samajh aaya', 'Abhi baaki', 'Match nahi hua', 'Extra sahi baatein', 'Model answer', 'Galatfahmi', 'Check pause hai', 'Poochha gaya sawaal'],
};
const badges = {
  en: ['Correct', 'Partly correct', 'Needs review', 'Needs clarification', 'Help requested', 'Answer shown'],
  hi: ['सही', 'आंशिक रूप से सही', 'दोबारा देखें', 'जवाब स्पष्ट करें', 'मदद माँगी', 'जवाब दिखाया'],
  hinglish: ['Sahi', 'Kuch hissa sahi', 'Dobara dekho', 'Jawab clear karo', 'Help maangi', 'Jawab dikhaya'],
};
const classifications = ['correct', 'partial', 'incorrect', 'uncertain', 'clarification-request', 'answer-request',
  'contradictory', 'paused', 'guided', 'dont-know', 'unrelated'];
const moreBadges = {
  en: ['Conflicting claims', 'Paused', 'Guided practice', 'Ready for an example', 'Outside this check'],
  hi: ['आपस में विरोधी बातें', 'रुकी हुई जाँच', 'मार्गदर्शित अभ्यास', 'उदाहरण से शुरुआत', 'जाँच से अलग सवाल'],
  hinglish: ['Claims match nahi hue', 'Pause hai', 'Guided practice', 'Example se shuru karo', 'Check se alag sawaal'],
};
const moreCopy = {
  en: ['Guided practice complete', 'Continue learning to open another check.', 'Correct with help', 'Question and evidence details', 'Tutor feedback', 'Initial question', 'Reassessment', 'Required ideas'],
  hi: ['मार्गदर्शित अभ्यास पूरा', 'नई जाँच के लिए पढ़ाई जारी रखें।', 'मदद के साथ सही', 'सवाल और जवाब का विवरण', 'ट्यूटर का सुझाव', 'पहला सवाल', 'नई जाँच', 'ज़रूरी विचार'],
  hinglish: ['Guided practice poori', 'Agla check kholne ke liye learning continue karo.', 'Help ke saath sahi', 'Sawaal aur evidence ki details', 'Tutor feedback', 'Pehla sawaal', 'Reassessment', 'Zaroori concepts'],
};
const nextActions = {
  en: ['Next step', 'Try the focused question.', 'Answer the missing part.', 'Try the reassessment.', 'Use the revision practice.', 'Answer the new question.', 'Restart this lesson to practise again.'],
  hi: ['अगला कदम', 'छोटे सवाल का जवाब दें।', 'बाकी हिस्से का जवाब दें।', 'नई जाँच का सवाल आज़माएँ।', 'दोहराने के लिए अभ्यास करें।', 'नए सवाल का जवाब दें।', 'अभ्यास के लिए पाठ दोबारा शुरू करें।'],
  hinglish: ['Agla step', 'Chhote sawaal ka jawab do.', 'Missing part ka jawab do.', 'Reassessment try karo.', 'Revision practice karo.', 'Naye sawaal ka jawab do.', 'Practice ke liye lesson restart karo.'],
};
const nextKeys = ['', 'retry', 'complete-answer', 'reassess', 'review', 'try-another'];
const seenAnswer = {
  en: 'Your answer matches a model answer you already saw.',
  hi: 'आपका जवाब पहले दिखाए गए नमूना जवाब से मिलता है।',
  hinglish: 'Aapka jawab pehle dikhaye gaye model answer se match hai.',
};

export function createCheckPanel(document, submit) {
  const byId = (id) => document.querySelector('#' + id);
  const panel = byId('understanding-check');
  const buttons = actions.map((action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-button';
    button.dataset.checkAction = action;
    button.addEventListener('click', () => submit(action === 'simpler' ? 'example' : action, button.textContent));
    byId('check-actions').append(button);
    return button;
  });
  const exitRevision = document.createElement('button');
  exitRevision.type = 'button';
  exitRevision.className = 'text-button';
  exitRevision.addEventListener('click', () => submit('assessment', exitRevision.textContent));
  byId('check-actions').append(exitRevision);
  let shownAssessment;
  let shownLanguage;
  return ({ session, topic, language, assessment, busy }) => {
    panel.hidden = !['test', 'adapt', 'paused', 'guided', 'complete'].includes(session.step);
    if (panel.hidden) {
      shownAssessment = undefined;
      return;
    }
    const labels = copy[language];
    const paused = ['paused', 'guided'].includes(session.step);
    const extra = moreCopy[language];
    const done = session.step === 'complete';
    const revision = session.revision;
    const phase = revision?.phase;
    const reviewWords = revisionLabels[language];
    panel.lang = topic.languages[language].htmlLang;
    byId('check-title').textContent = phase ? reviewWords.active : labels[0];
    const context = byId('check-context');
    context.hidden = !revision;
    if (revision) context.textContent = describeRevision(topic, revision, language)[0];
    const question = revision ? (phase === 'active' ? revisionPrompt(topic, revision, language) : reviewWords[phase])
      : session.step === 'guided' ? extra[0] : paused ? labels[8] : done ? assessment?.question || '' : displayedQuestion(topic, session, language);
    const questionNode = byId('check-question');
    if (questionNode.textContent !== question) questionNode.textContent = question;
    const movedFocus = [...buttons, exitRevision].includes(document.activeElement);
    buttons.forEach((button, index) => {
      button.textContent = controls[language][index];
      const resume = actions[index] === 'continue';
      button.hidden = revision ? (phase === 'active' ? resume : !resume) : done || (resume ? !paused : paused);
      button.disabled = busy;
    });
    exitRevision.textContent = { en: 'Resume understanding check', hi: 'समझ जाँच जारी रखें', hinglish: 'Understanding check continue karo' }[language];
    exitRevision.hidden = !revision || !['test', 'adapt', 'paused', 'guided'].includes(session.step);
    exitRevision.disabled = busy;
    if (movedFocus && document.activeElement?.hidden) {
      (revision && phase !== 'active' || paused ? buttons.at(-1) : done ? questionNode : buttons[0]).focus();
    }
    if (shownAssessment === assessment && shownLanguage === language) return;
    shownAssessment = assessment;
    shownLanguage = language;
    const feedback = byId('check-feedback');
    feedback.replaceChildren();
    if (!assessment) {
      if (session.step === 'guided') feedback.textContent = extra[1];
      return;
    }
    const item = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      return element;
    };
    const badge = assessment.kind === 'dont-know' ? 'dont-know' : assessment.classification;
    feedback.append(item('h3', badge === 'correct' && assessment.assistance.length ? extra[2]
      : [...badges[language], ...moreBadges[language]][classifications.indexOf(badge)]),
      item('p', assessment.answerAlreadySeen && assessment.classification === 'correct' ? seenAnswer[language]
        : assessmentReason(language, assessment.classification)));
    const name = (id) => conceptLabel(id, language) || id;
    const list = document.createElement('dl');
    const evidenceDetails = document.createElement('dl');
    const row = (label, value, destination = list) => { if (value) destination.append(item('dt', label), item('dd', value)); };
    if (assessment.question !== question) row(labels[9], assessment.question, evidenceDetails);
    if (!['answer-request', 'clarification-request', 'paused'].includes(assessment.classification)) {
      row(labels[1], assessment.studentResponse, evidenceDetails);
      row(labels[2], assessment.demonstrated.map(name).join(' · '));
      row(labels[3], assessment.missing.map(name).join(' · '));
      row(labels[4], assessment.contradicted.map(name).join(' · '), assessment.classification === 'contradictory' ? list : evidenceDetails);
      row(labels[5], assessment.additional.map(name).join(' · '));
      if (assessment.misconception) {
        row(labels[7], language === 'en' ? misconceptionNames[assessment.misconception]
          : topic.languages[language][assessment.misconception]);
      }
    }
    if (assessment.classification === 'answer-request') row(labels[6], modelAnswer(topic.id, assessment.variant || assessment.stage, language));
    row(extra[4], assessment.feedback);
    const steps = nextActions[language];
    row(steps[0], assessment.nextAction === 'continue' ? extra[1]
      : steps[nextKeys.indexOf(assessment.nextAction === 'clarify' ? 'retry' : assessment.nextAction)]);
    feedback.append(list);
    const details = document.createElement('details');
    row(extra[7], assessment.required.map(name).join(' · '), evidenceDetails);
    details.append(item('summary', extra[3]), item('p', extra[assessment.stage === 'initial' ? 5 : 6]), evidenceDetails);
    feedback.append(details);
  };
}
