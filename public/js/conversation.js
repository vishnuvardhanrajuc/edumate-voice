import { normalizeSpeech } from './language.js';

const controls = {
  greet: /^(?:hello|hi|hey|namaste|namaskar|नमस्ते|नमस्कार|हाय)$/u,
  thanks: /^(?:thank you|thanks|shukriya|dhanyavaad|धन्यवाद|शुक्रिया|थैंक यू)$/u,
  acknowledge: /^(?:okay|ok|theek hai|thik hai|ठीक है|अच्छा)$/u,
  assessment: /^(?:(?:resume|start|return to) (?:the )?(?:assessment|understanding check)|समझ जाँच जारी रखो|check continue karo)$/u,
  answer: /^(?:(?:please )?(?:show(?: me)? (?:the )?(?:correct |model )?answer|what is the (?:correct )?answer)|सही जवाब दिखाओ|सही उत्तर बताइए|sahi jawab dikhao|correct answer batao)$/u,
  'repeat-question': /^(?:repeat (?:the )?question|say the question again|सवाल दोहराओ|सवाल फिर से पूछो|question repeat karo|question phir se bolo)$/u,
  another: /^(?:try another question|another question|next practice question|दूसरा सवाल पूछो|नया सवाल दो|(?:dusra|doosra) question(?: do)?|naya question do)$/u,
  'dont-know': /^(?:i don t know|i do not know|not sure|पता नहीं|मुझे नहीं पता|pata nahi|mujhe nahi pata)$/u,
  skip: /^(?:skip(?: for now)?|skip (?:this|(?:this|the) question)|अभी छोड़ो|अभी छोड़ दें|abhi skip karo|skip karo)$/u,
  continue: /^(?:continue learning|resume lesson|सीखना जारी रखें|पढ़ाई जारी रखो|learning continue karo|lesson resume karo)$/u,
  pause: /^(?:(?:please )?pause(?: listening)?|(?:thoda )?ruko|ruk jao|रुको|रुक जाओ|ठहरो)$/u,
  resume: /^(?:(?:please )?resume(?: listening)?|continue|jaari rakho|जारी रखो|जारी रखें)$/u,
  stop: /^(?:(?:please )?stop(?: listening)?|band karo|बंद करो|बन्द करो)$/u,
  hint: /^(?:(?:can you give me |give me |i need |may i have )?(?:a |some )?(?:hint|clue)(?: please| do| de do| dedo| dijiye)?|(?:एक )?(?:संकेत|इशारा)(?: दो| दें| दीजिए)?)$/u,
  example: /^(?:(?:explain (?:it )?differently|explain (?:it )?(?:another|a different) way|explain again differently)|(?:give (?:me )?|show (?:me )?)?(?:an? )?(?:another |different |alternative |new )?example(?: please| do| batao)?|(?:ek )?(?:aur |dusra |doosra )?(?:example|udaharan)(?: do| batao| de do)|(?:एक |दूसरा |और |एक और )?उदाहरण(?: दो| दें| बताओ| बताइए)?|दूसरे तरीके से समझाओ|(?:alag|dusre|doosre) tar(?:ee|i)ke se samjhao)$/u,
  simpler: /\b(?:explain (?:it |that )?(?:more )?simply|(?:a )?simpler explanation|(?:simple|easy) (?:words|language|way)|(?:aasaan|asan|aasan) (?:shabdon mein|tarike se)|simple (?:tarike se|mein|(?:hindi|english|hinglish) (?:mein|me)))(?: please)?\b|(?:आसान|सरल) (?:शब्दों|भाषा) में|आसान तरीके से/u,
  clarify: /^(?:(?:please )?(?:clarify|what (?:do you mean|does that mean|was the question)|i (?:don t|do not|didn t|did not) understand|why|how)|(?:mujhe )?samajh nahi (?:aaya|aya)|(?:मुझे )?समझ नहीं आया|सवाल (?:क्या था|दोहराओ)|प्रश्न दोहराएँ|क्यों|कैसे|kyun|kaise)$/u,
  repeat: /^(?:(?:(?:can you |could you |please )?(?:explain|say|repeat|go over) (?:it |this |that |the concept |the lesson )?)?again(?: please)?|(?:please )?repeat(?: (?:this|that|it|please))?|(?:phir|fir) se(?: (?:samjha do|samjhao|samjhaiye|batao))?|(?:samjhao |samjha do )?(?:dobara|dubara)(?: (?:samjhao|samjha do|batao))?|(?:एक बार )?(?:फिर से|फिर|दोबारा|दुबारा)(?: समझाओ| समझा दो| समझाइए| बताओ| बताइए)?)$/u,
  topics: /^(?:change topic|switch topic|different topic|another topic|show topics|topic library|dusra topic|topic badlo|दूसरा विषय|विषय बदलो|विषय दिखाओ)$/u,
};

const languageNames = {
  en: 'english|angrezi|अंग्रेज़ी|अंग्रेजी',
  hi: 'hindi|हिंदी|हिन्दी',
  hinglish: 'hinglish|हिंगलिश',
  auto: 'auto|automatic|ऑटो',
};

export function languageInstruction(input) {
  const text = normalizeSpeech(input);
  for (const [language, names] of Object.entries(languageNames)) {
    const match = text.match(new RegExp(`(?:^| )(?:${names})(?: |$)`, 'u'));
    if (!match) continue;
    const rest = `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`.trim();
    const directive = /\b(?:switch to|change to|speak in|respond in|reply in|use|mein|me|change language|switch language)\b|में|बोलो|बात करो|बदल/u;
    const onlyLanguage = /^(?:(?:please )?(?:switch to|change to|speak in|respond in|reply in|use|switch language to|change language to)(?: please)?|(?:main |mein |me )?(?:bolo|baat karo|boliye|samjhao|please)|में (?:बोलो|बात करो|बोलिए|समझाओ))$/u;
    if (directive.test(rest) || rest.endsWith(' in')) return { language, persistent: onlyLanguage.test(rest) };
  }
  return null;
}

export function conversationCommand(input) {
  const text = normalizeSpeech(input);
  return Object.keys(controls).find((name) => controls[name].test(text)) || null;
}

export function asksAboutQuestion(text) {
  return /^(?:(?:can|could|would) you (?:rephrase|put|say|repeat|read|tell me what)(?: |$)|(?:are you asking|are we (?:ignoring|assuming)|do you mean|do you want (?:me to|the)|does (?:the question|that) mean|when you say|what do you mean by|which (?:layer|part|quantity|side|number|one) (?:are we|are you)|should i (?:describe|compare|name|give)|do i have to (?:name|show))(?: |$))|(?:^| )(?:सवाल का मतलब|सवाल फिर से|question ka matlab)(?: |$)/u.test(text);
}
