import { transferQuestion } from './transfer-questions.js';
import { acknowledgeEvidence } from './concept-copy.js';

// Focused follow-ups refer to the current prompt without importing another scene's numbers.
const questions = {
  'constant-velocity': ['With zero net force, does the moving object keep the same velocity or stop?',
    'कुल बल शून्य हो तो चलती वस्तु उसी वेग से चलेगी या रुक जाएगी?', 'Zero net force par moving object ki velocity same rahegi ya woh ruk jayega?'],
  'net-force-changes-motion': ['What kind of net force would change its speed or direction?',
    'उसकी चाल या दिशा बदलने के लिए कुल बल कैसा होना चाहिए?', 'Speed ya direction badalne ke liye net force kaisi honi chahiye?'],
  'greater-mass-less-acceleration': ['With the same net force, does the heavier object accelerate more or less?',
    'उसी कुल बल पर भारी वस्तु का त्वरण ज़्यादा होगा या कम?', 'Same net force par heavier object ka acceleration zyada hoga ya kam?'],
  'force-divided-by-mass': ['How do you use force and mass to calculate acceleration?',
    'बल और द्रव्यमान से त्वरण कैसे निकालेंगे?', 'Force aur mass se acceleration kaise nikaaloge?'],
  'equal-force': ['Which push is stronger, or are the two pushes equal?',
    'कौन सा धक्का ज़्यादा है, या दोनों बराबर हैं?', 'Kaunsa push stronger hai, ya dono barabar hain?'],
  'opposite-directions': ['Do the two forces point in the same direction or in opposite directions?',
    'दोनों बल एक ही दिशा में लगते हैं या विपरीत दिशाओं में?', 'Dono forces same direction mein hain ya opposite directions mein?'],
  'downward-gravity': ['Which way does Earth’s gravity accelerate the objects?',
    'पृथ्वी का गुरुत्व वस्तुओं को किस दिशा में गति देता है?', 'Earth ki gravity objects ko kis direction mein accelerate karti hai?'],
  'same-free-fall-acceleration': ['Without air resistance, do the two objects gain speed at the same rate?',
    'हवा की रुकावट न हो तो क्या दोनों की चाल एक ही दर से बढ़ेगी?', 'Air resistance na ho toh dono ki speed same rate se badhegi?'],
  'current-doubles': ['When the voltage doubles, what happens to the current?',
    'वोल्टेज दोगुना होने पर धारा का क्या होता है?', 'Voltage double ho toh current ka kya hota hai?'],
  'constant-resistance': ['Which electrical quantity must stay the same for this comparison?',
    'इस तुलना में कौन सी विद्युत राशि वही रहनी चाहिए?', 'Is comparison mein kaunsi electrical quantity same rehni chahiye?'],
  'lower-ph-acidic': ['Would you call this sample acidic or basic?',
    'यह नमूना अम्लीय है या क्षारीय?', 'Yeh sample acidic hai ya basic?'],
  'below-neutral': ['Is the sample’s pH below or above 7?',
    'नमूने का पीएच 7 से कम है या ज़्यादा?', 'Sample ka pH 7 se neeche hai ya upar?'],
  'new-substance': ['What has to form for this to count as a chemical reaction?',
    'इसे रासायनिक अभिक्रिया कहने के लिए क्या बनना चाहिए?', 'Chemical reaction hone ke liye kya banna chahiye?'],
  'gas-evidence': ['What do the bubbles tell you is being released?',
    'बुलबुले किसके निकलने का संकेत हैं?', 'Bubbles se kya pata chalta hai ki kya release ho raha hai?'],
  'electron-count': ['How many electrons balance the protons given in this question?',
    'इस सवाल में दिए गए प्रोटॉन को संतुलित करने के लिए कितने इलेक्ट्रॉन चाहिए?', 'Is question mein diye gaye protons ko balance karne ke liye kitne electrons chahiye?'],
  'element-by-protons': ['Which particle count tells you what element it is?',
    'किस कण की गिनती से तत्व की पहचान होती है?', 'Kaun se particle ki count se element pata chalta hai?'],
  'carbon-dioxide': ['Which gas does a leaf take in from the air to make sugar?',
    'शर्करा बनाने के लिए पत्ती हवा से कौन सी गैस लेती है?', 'Sugar banane ke liye leaf air se kaunsi gas leti hai?'],
  water: ['What liquid reaches the leaf from the roots?',
    'जड़ों से पत्ती तक कौन सा तरल पहुँचता है?', 'Roots se leaf tak kaunsa liquid pahunchta hai?'],
  'makes-sugar': ['What food does the leaf make?',
    'पत्ती कौन सा भोजन बनाती है?', 'Leaf kaunsa food banati hai?'],
  'uses-oxygen': ['Which gas do cells use in aerobic respiration?',
    'वायवीय श्वसन में कोशिकाएँ कौन सी गैस लेती हैं?', 'Aerobic respiration mein cells kaunsi gas use karte hain?'],
  'breaks-down-glucose': ['Which sugar is the fuel for the cells?',
    'कोशिकाओं के ईंधन के रूप में कौन सी शर्करा काम आती है?', 'Cells kis sugar ko fuel ki tarah use karte hain?'],
  'releases-energy-in-cells': ['What useful result does respiration give the cell?',
    'श्वसन से कोशिका को क्या मिलता है?', 'Respiration se cell ko kya useful cheez milti hai?'],
  'nucleus-has-dna': ['What carries genetic information inside a typical nucleus?',
    'केंद्रक में आनुवंशिक जानकारी किसमें होती है?', 'Nucleus ke andar genetic information kisme hoti hai?'],
  'membrane-controls-exchange': ['What does the membrane control at the edge of the cell?',
    'कोशिका की झिल्ली उसके किनारे पर किसका नियंत्रण करती है?', 'Cell membrane boundary par kya control karti hai?'],
  'heterozygote-shows-dominant': ['Does a Tt pea plant appear tall or short in this example?',
    'इस उदाहरण में Tt वाला मटर का पौधा लंबा दिखेगा या छोटा?', 'Is example mein Tt pea plant tall dikhega ya short?'],
  'recessive-allele-can-pass': ['Can a tall Tt plant pass its small t on to offspring?',
    'क्या लंबा Tt पौधा अपना छोटा t संतान को दे सकता है?', 'Kya tall Tt plant small t allele offspring ko pass kar sakta hai?'],
  solution: ['What number makes the current equation true?', 'अभी के समीकरण को कौन सी संख्या सही बनाती है?', 'Current equation kis number par true hogi?'],
  'both-sides': ['What operation keeps both sides of this equation equal?',
    'इस समीकरण के दोनों पक्ष बराबर रखने के लिए कौन सी क्रिया करेंगे?', 'Equation ko balanced rakhne ke liye dono sides par kya karoge?'],
  'first-root': ['What value makes the first factor zero?',
    'किस मान पर पहला गुणनखंड शून्य होगा?', 'Pehla factor kis value par zero hoga?'],
  'second-root': ['What value makes the second factor zero?',
    'किस मान पर दूसरा गुणनखंड शून्य होगा?', 'Doosra factor kis value par zero hoga?'],
  'hypotenuse-length': ['How long is the hypotenuse in the current example?',
    'अभी के उदाहरण में कर्ण कितना लंबा है?', 'Current example mein hypotenuse kitna lamba hai?'],
  'add-the-squares': ['Do you add the two lengths directly, or add their squares?',
    'दोनों लंबाइयाँ सीधे जोड़ेंगे या उनके वर्ग जोड़ेंगे?', 'Dono lengths seedhe add karoge ya unke squares?'],
};

const languageIndex = { en: 0, hi: 1, hinglish: 2 };
export const conceptQuestion = (id, language) => questions[id]?.[languageIndex[language]];

export function questionVariant(session) {
  return session.questionVariant || ((session.step === 'adapt' || session.resumeStep === 'adapt') ? 'reassessment' : 'initial');
}
export function rubricFor(topic, session) {
  const variant = questionVariant(session);
  if (variant === 'initial') return topic.rubric;
  return (variant === 'transfer' && topic.transferRubric) || topic.reassessmentRubric || topic.rubric;
}

export function fullQuestion(topic, session, language) {
  const variant = questionVariant(session);
  if (variant === 'transfer') return transferQuestion(topic, language);
  return topic.languages[language][variant === 'reassessment' ? 'reassess' : 'question'];
}

export function missingConcept(topic, session, evidence = session.evidence || []) {
  const concepts = rubricFor(topic, session).concepts;
  return concepts.find(({ id }) => session.disputed?.includes(id) && !evidence.includes(id))
    || concepts.find(({ id }) => !evidence.includes(id));
}

export function focusedQuestion(topic, session, language, evidence = session.evidence || []) {
  const missing = missingConcept(topic, session, evidence);
  return conceptQuestion(missing?.id, language)
    || fullQuestion(topic, session, language);
}

export function assessmentPrompt(topic, session, language, evidence = session.evidence || []) {
  if (session.disputed?.length) return [focusedQuestion(topic, session, language, evidence)];
  const copy = topic.languages[language];
  const focus = topic.focus || {};
  const special = evidence.length && Object.hasOwn(focus, evidence[0]) && focus[evidence[0]];
  if (special && evidence.length === 1) return [copy[special]];
  return evidence.length ? [acknowledgeEvidence(evidence, language) || copy.partial, focusedQuestion(topic, session, language, evidence)].filter(Boolean)
    : [fullQuestion(topic, session, language)];
}

export function displayedQuestion(topic, session, language) {
  if (session.recovery) return focusedQuestion(topic, session, language);
  return assessmentPrompt(topic, session, language).at(-1);
}

export function clarifyAnswer(topic, session, language) {
  const copy = topic.languages[language];
  const recovery = (session.recovery || 0) % 4 + 1;
  // Rotate through the focused question, hint, simpler explanation, and another example.
  const support = [null, copy.hint, copy.simpler, copy.alternative][recovery - 1];
  const help = [null, 'hint', 'explanation', 'worked-example'][recovery - 1];
  const assistance = help ? [...new Set([...(session.assistance || []), help])] : session.assistance;
  return {
    session: { ...session, recovery, ...(assistance ? { assistance } : {}) },
    paragraphs: support ? [support, focusedQuestion(topic, session, language)] : [focusedQuestion(topic, session, language)],
    ...(help ? { checkpoint: true, help } : {}),
  };
}
