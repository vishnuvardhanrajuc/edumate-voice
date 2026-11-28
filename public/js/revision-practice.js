import { fullQuestion, rubricFor } from './coaching.js';
import { evaluateAnswer } from './assessment.js';
import { modelAnswer } from './model-answers.js';

export function topicRevision(topic, language, misconception) {
  const copy = topic.languages[language];
  // Newton's lesson has three distinct teaching branches and revision tasks.
  const thirdLaw = {
    heavier: {
      en: 'Draw equal force arrows for a heavier skater and a lighter skater. Explain why their changes in motion can differ.',
      hi: 'भारी और हल्के स्केटर के लिए बराबर बल के तीर बनाएँ। समझाएँ कि उनकी गति अलग तरह से क्यों बदल सकती है।',
      hinglish: 'Heavy aur light skater ke equal force arrows banao. Explain karo ki unka motion alag kyun change ho sakta hai.',
    },
    direction: {
      en: 'Draw the directions of a hand pushing a wall and the wall pushing back.',
      hi: 'हाथ के दीवार पर बल और दीवार के हाथ पर बल की दिशाएँ बनाएँ।',
      hinglish: 'Hand wall ko kis direction mein push karta hai aur wall ka push kis taraf hai, dono arrows banao.',
    },
    sameObject: {
      en: 'Label which object receives each force when a swimmer pushes water.',
      hi: 'तैराक और पानी का चित्र बनाइए। हर बल किस पर लगता है, लिखें।',
      hinglish: 'Swimmer aur water ka sketch banao. Har force kis object par lagti hai, label karo.',
    },
  };
  return (topic.id === 'newtons-third-law' && thirdLaw[misconception]?.[language]) || copy.revision || topic.revision?.[language];
}

const activities = new Set(['newtons-first-law', 'newtons-third-law', 'atomic-structure', 'photosynthesis',
  'human-respiration', 'cell-structure', 'heredity', 'linear-equations']);
const variants = ['initial', 'reassessment', 'transfer'];
const mistakes = ['heavier', 'direction', 'sameObject'];

const worked = {
  'newtons-first-law': [
    'When the bus starts, the floor carries your feet forward. The upper body tends to remain at rest for a moment, so it leans backward relative to the bus. Think through the example while seated or from a safe place.',
    'बस चलने पर फ़र्श पैरों को आगे ले जाता है। ऊपरी शरीर पल भर रुका रहने की कोशिश करता है, इसलिए बस के सापेक्ष पीछे झुकता है। इसे बैठे हुए या सुरक्षित जगह से सोचें।',
    'Bus start ho toh floor pair aage le jaata hai. Upper body inertia ki wajah se pal bhar rest mein rehti hai, isliye bus ke relative peeche jhukti hai. Example ko baithkar ya safe jagah se socho.',
  ],
  'newtons-second-law': [
    'Use acceleration = net force divided by mass. The 2 kg cart accelerates at 4 m/s² and the 4 kg cart at 2 m/s².',
    'त्वरण = कुल बल ÷ द्रव्यमान। दो किलो की ठेली का त्वरण 4 मीटर प्रति सेकंड वर्ग और चार किलो की ठेली का 2 मीटर प्रति सेकंड वर्ग है।',
    'Acceleration = net force divided by mass. Two kilo cart ka acceleration 4 m/s² aur four kilo cart ka 2 m/s² hai.',
  ],
  'newtons-third-law': [
    'Draw equal-length arrows in opposite directions. Put the hand’s push on the wall and the wall’s push on the hand.',
    'समान लंबाई के तीर विपरीत दिशाओं में बनाएँ। हाथ का बल दीवार पर और दीवार का बल हाथ पर लगाएँ।',
    'Equal-length arrows opposite directions mein banao. Hand ka push wall par aur wall ka push hand par dikhao.',
  ],
  gravitation: [
    'Gravity pulls both pages downward and air resistance pushes upward as they fall. At the same speed and mass, the flat page generally has greater drag because it presents a larger area to the air.',
    'गुरुत्व दोनों कागज़ों को नीचे खींचता है और गिरते समय हवा का प्रतिरोध ऊपर की ओर लगता है। समान चाल और द्रव्यमान पर खुले कागज़ का क्षेत्रफल अधिक होता है, इसलिए उस पर आम तौर पर हवा का ज़्यादा प्रतिरोध लगता है।',
    'Gravity dono pages ko neeche kheenchti hai aur girte waqt air resistance upar lagta hai. Same speed aur mass par flat page ka zyada area air ke saamne hota hai, isliye generally drag zyada hota hai.',
  ],
  'ohms-law': [
    'At 4 volts, 4 ÷ 4 gives 1 amp. At 8 volts, 8 ÷ 4 gives 2 amps. The resistance stayed at 4 ohms.',
    '4 वोल्ट पर 4 ÷ 4 से 1 ऐम्पियर मिलता है। 8 वोल्ट पर 8 ÷ 4 से 2 ऐम्पियर। प्रतिरोध 4 ओम ही रहा।',
    'Four volts par 4 ÷ 4 se 1 amp milta hai. Eight volts par 8 ÷ 4 se 2 amps. Resistance 4 ohms hi raha.',
  ],
  'acids-bases-ph': [
    'At room temperature, pH 2 is acidic, pH 7 is neutral and pH 9 is basic.',
    'कमरे के तापमान पर पीएच 2 अम्लीय, पीएच 7 उदासीन और पीएच 9 क्षारीय है।',
    'Room temperature par pH 2 acidic, pH 7 neutral aur pH 9 basic hai.',
  ],
  'chemical-reactions': [
    'Melting ice only changes the state of water. Rusting forms iron oxides, and the lemon juice and baking soda mixture forms new products including carbon dioxide gas.',
    'बर्फ पिघलने में पानी की अवस्था बदलती है। लोहे में जंग लगने से आयरन ऑक्साइड बनते हैं। नींबू और बेकिंग सोडे से कार्बन डाइऑक्साइड सहित नए पदार्थ बनते हैं।',
    'Ice melt ho toh water ki state change hoti hai. Rusting mein iron oxides bante hain. Nimbu aur baking soda se carbon dioxide jaisi new products banti hain.',
  ],
  'atomic-structure': [
    'Label six electrons, one for each proton. The charges balance in the neutral carbon atom.',
    'छह इलेक्ट्रॉन दिखाएँ, हर प्रोटॉन के लिए एक। उदासीन कार्बन परमाणु में आवेश संतुलित हैं।',
    'Six electrons label karo, har proton ke liye ek. Neutral carbon atom mein charges balance hain.',
  ],
  photosynthesis: [
    'Water enters from the roots and carbon dioxide from the air. Light supplies energy. Sugar is made and oxygen is released.',
    'पानी जड़ों से और कार्बन डाइऑक्साइड हवा से आती है। प्रकाश ऊर्जा देता है। शर्करा बनती है और ऑक्सीजन निकलती है।',
    'Paani roots se aur carbon dioxide air se aati hai. Light energy deti hai. Sugar banti hai aur oxygen release hoti hai.',
  ],
  'human-respiration': [
    'Oxygen moves from the lungs into the blood and then to the muscle cell. The cell uses oxygen and glucose to obtain usable energy.',
    'ऑक्सीजन फेफड़ों से खून में और फिर मांसपेशी की कोशिका तक जाती है। कोशिका ऑक्सीजन और ग्लूकोज़ का उपयोग करके काम की ऊर्जा पाती है।',
    'Oxygen lungs se blood mein aur phir muscle cell tak jaati hai. Cell oxygen aur glucose se usable energy paati hai.',
  ],
  'cell-structure': [
    'Both typical cells have a membrane and a nucleus. Draw the additional cell wall outside the plant cell membrane only.',
    'दोनों सामान्य कोशिकाओं में झिल्ली और केंद्रक होते हैं। पौधे की कोशिका में झिल्ली के बाहर कोशिका भित्ति भी बनाएँ।',
    'Dono typical cells mein membrane aur nucleus hote hain. Sirf plant cell mein membrane ke bahar cell wall bhi banao.',
  ],
  heredity: [
    'The four boxes are TT, Tt, Tt and tt. Only tt gives a short plant in this example, so the chance is one in four.',
    'चार खानों में TT, Tt, Tt और tt आते हैं। इस उदाहरण में केवल tt पौधा छोटा होता है, इसलिए संभावना चार में से एक है।',
    'Four boxes TT, Tt, Tt aur tt hain. Is example mein sirf tt short hai, toh chance one in four hai.',
  ],
  'linear-equations': [
    'For example, x + 4 = 10. Subtract 4 from both sides to get x = 6. Substitution gives 6 + 4 = 10.',
    'उदाहरण: x + 4 = 10। दोनों पक्षों से 4 घटाने पर x = 6। वापस रखने पर 6 + 4 = 10 मिलता है।',
    'Example x + 4 = 10. Dono sides se 4 subtract karo, toh x = 6. Wapas rakhne par 6 + 4 = 10.',
  ],
  'quadratic-equations': [
    'The product expands to x² − 7x + 6. Substituting 1 or 6 gives zero. Each root makes one factor zero.',
    'गुणा करने पर x² − 7x + 6 मिलता है। 1 या 6 रखने पर शून्य मिलता है। हर मूल एक गुणनखंड को शून्य करता है।',
    'Product expand karo toh x² − 7x + 6. 1 ya 6 substitute karne se zero milta hai. Har root ek factor ko zero karta hai.',
  ],
  'pythagorean-theorem': [
    '7² + 24² = 49 + 576 = 625, and 25² = 625. The triangle is right-angled, with 25 as the hypotenuse.',
    '7² + 24² = 49 + 576 = 625 और 25² भी 625 है। त्रिभुज समकोण है और 25 लंबाई वाली भुजा कर्ण है।',
    '7² + 24² = 49 + 576 = 625 aur 25² bhi 625 hai. Triangle right-angled hai, aur 25 wali side hypotenuse hai.',
  ],
};

const topicWorked = {
  heavier: [
    'Draw equal force arrows for both skaters. The same force gives the lighter skater a larger acceleration.',
    'दोनों स्केटरों के लिए बराबर बल के तीर बनाएँ। समान बल से हल्के स्केटर का त्वरण अधिक होता है।',
    'Dono skaters ke equal force arrows banao. Same force par lighter skater ka acceleration zyada hota hai.',
  ],
  direction: worked['newtons-third-law'],
  sameObject: [
    'The swimmer pushes the water backward. The water pushes the swimmer forward. Each arrow belongs to the object receiving that push.',
    'तैराक पानी को पीछे धकेलता है। पानी तैराक को आगे धकेलता है। हर तीर उस वस्तु पर बनाएँ जिस पर बल लगता है।',
    'Swimmer paani ko peeche push karta hai aur paani swimmer ko aage push karta hai. Har arrow us object par banao jise push lagta hai.',
  ],
};

export const revisionLabels = {
  en: { active: 'Revision practice', paused: 'Revision paused', done: 'Revision reviewed', activity: 'Offline activity. Compare your work with the example when ready.',
    separate: 'Practice here is separate from your understanding check.', compare: 'Compare your explanation with this worked example.',
    check: 'Your response covers the ideas in this practice question.', next: 'Say “continue learning” for the next practice question or name a topic.',
    missing: 'Try this part of the question.', resume: 'Say “continue learning” when you’re ready.', reply: 'Share your answer, ask for help or skip.' },
  hi: { active: 'दोहराने का अभ्यास', paused: 'अभ्यास रुका है', done: 'अभ्यास देख लिया', activity: 'यह गतिविधि बाहर करें। तैयार होने पर उदाहरण से अपना काम मिलाएँ।',
    separate: 'यह अभ्यास आपकी समझ जाँच से अलग है।', compare: 'अपनी व्याख्या इस उदाहरण से मिलाएँ।', check: 'आपके उत्तर में अभ्यास के ज़रूरी विचार हैं।',
    next: 'अगले अभ्यास के लिए “पढ़ाई जारी रखो” कहें या किसी विषय का नाम लें।', missing: 'सवाल के इस हिस्से पर विचार करें।',
    resume: 'तैयार हों तो “पढ़ाई जारी रखो” कहें।', reply: 'अपना जवाब दें, मदद माँगें या अभी छोड़ दें।' },
  hinglish: { active: 'Revision practice', paused: 'Revision pause hai', done: 'Revision dekh liya', activity: 'Yeh offline activity hai. Ready ho toh example se apna kaam compare karo.',
    separate: 'Yeh practice aapki understanding check se alag hai.', compare: 'Apni explanation is worked example se compare karo.',
    check: 'Aapke jawab mein is practice ke zaroori ideas hain.', next: 'Agli practice ke liye “continue learning” bolo ya topic ka naam lo.',
    missing: 'Sawaal ka yeh part try karo.', resume: 'Ready ho toh “continue learning” bolo.', reply: 'Jawab do, help maango ya skip karo.' },
};

export function revisionCheckpoint(value, topicId) {
  if (!['active', 'paused', 'done'].includes(value?.phase)) return null;
  if (['lesson', ...variants].includes(value.task) || topicId === 'newtons-third-law' && mistakes.includes(value.task)) {
    return { task: value.task, phase: value.phase };
  }
  return null;
}

export function revisionPrompt(topic, revision, language) {
  if (variants.includes(revision.task)) return fullQuestion(topic, { questionVariant: revision.task }, language);
  return topicRevision(topic, language, revision.task);
}

export function describeRevision(topic, revision, language) {
  const task = revision.task;
  const words = revisionLabels[language];
  return [mistakes.includes(task) || task === 'lesson' && activities.has(topic.id) ? words.activity : words.separate,
    revisionPrompt(topic, revision, language)];
}

export function startRevision(session, topic, language, task = 'lesson') {
  const revision = revisionCheckpoint({ task, phase: 'active' }, topic.id) || { task: 'lesson', phase: 'active' };
  return { session: { ...session, revision }, paragraphs: describeRevision(topic, revision, language), checkpoint: true };
}

export function reviewRevision(session, topic, input, language, command) {
  const { task, phase } = session.revision;
  const words = revisionLabels[language];
  const variant = variants.includes(task);
  const answer = variant ? modelAnswer(topic.id, task, language)
    : (topicWorked[task] || worked[topic.id])[{ en: 0, hi: 1, hinglish: 2 }[language]];
  const prompt = revisionPrompt(topic, session.revision, language);
  const reply = (paragraphs, status = phase) => ({
    session: status === phase ? session : { ...session, revision: { task, phase: status } },
    paragraphs, checkpoint: status !== phase,
  });
  if (phase === 'paused') {
    return ['continue', 'resume'].includes(command) ? startRevision(session, topic, language, task) : reply([words.paused, words.resume]);
  }
  if (command === 'skip') return reply([words.paused, words.resume], 'paused');
  if (command === 'another' || (phase === 'done' && ['continue', 'resume'].includes(command))) {
    return startRevision(session, topic, language, task === 'transfer' ? 'reassessment' : 'transfer');
  }
  if (command === 'answer') return reply([answer, words.next], 'done');
  if (['repeat-question', 'continue', 'resume'].includes(command)) return reply([prompt]);
  if (command === 'hint' && variant) return reply([topic.languages[language].hint, prompt]);
  if (['hint', 'simpler', 'example', 'repeat', 'dont-know', 'clarify'].includes(command)) {
    return reply([answer, phase === 'done' ? words.next : prompt]);
  }
  if (phase === 'done') return reply([words.done, words.next]);
  if (variant) {
    const result = evaluateAnswer(input, rubricFor(topic, { questionVariant: task }));
    if (result.status === 'correct') return reply([words.check, words.next], 'done');
    if (result.status === 'uncertain' || result.conflicts?.length) return { ...reply([words.reply, prompt]), clarification: true };
    return reply([words.compare, answer, prompt]);
  }
  return reply([words.compare, answer, words.next], 'done');
}
