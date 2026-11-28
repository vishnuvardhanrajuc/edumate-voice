import { lesson } from './lesson.js';
import { biology } from './lessons-biology.js';
import { chemistry } from './lessons-chemistry.js';
import { mathematics } from './lessons-math.js';
import { physics } from './lessons-physics.js';


const equalSize = /^(?:same|samaan|समान)$|\b(?:equal(?:ly)?(?! (?:speed|acceleration))|(?:same|identical) (?:size|strength|magnitude|amount of force|force(?:s)?)|same sized pushes|identical strength|strength (?:is identical|identical|matches)|barabar|baraabar|neither (?:(?:push|force|one) )?(?:is stronger|gets a bigger push))\b|बराबर|समान परिमाण|परिमाण एक जैसा|एक जितने जोरदार/iu;
const opposedAxes = new Map([['left', 'right'], ['right', 'left'], ['east', 'west'], ['west', 'east'], ['forward', 'backward'], ['backward', 'forward']]);
const axisPairs = [...opposedAxes].map(([first, second]) =>
  String.raw`\b(?:one|first|ek).{0,25}\b${first}\b.{0,14}\b(?:other|second|doosra).{0,27}\b${second}\b|\bpush (?:to |toward )(?:the )?${first}.{0,34}\bpush (?:to |toward )(?:the )?${second}\b`).join('|');
const oppositeDirection = /\b(?:opposite|opposing|reverse senses|vipreet|viprit|ulti|away from each other)\b|विपरीत|उलट[ीे]|एक.{0,12}(?:बाईं|आगे).{0,16}दूसर[ाी].{0,12}(?:दाईं|पीछे)/iu;
const unequalSize = /\b(?:heavier|heavy|bigger) (?:skater |one )?push(?:es)? harder\b|\b(?:more force|greater force|less force|unequal|not equal|not the same size|aren t equal|isn t equal|zyada force|jyada force|bara?abar nahi|(?:push|force) is (?:greater|larger|stronger)|(?:times|twice) as much force|no force acts on either)\b|(?:ज़्यादा|ज्यादा|अधिक|कम) बल|(?:बराबर|समान) नहीं/iu;
const sameDirection = /\b(?:same (?:way|direction(?:s)?)|both (?:point |go |push )?(?:left|right|toward.{0,14}together)|not (?:in )?opposite|aren t opposite|isn t opposite)\b|एक ही दिशा|समान दिशा|(?:विपरीत|opposite)(?: (?:दिशा|दिशाओं) में)? नहीं|\b(?:opposite|vipreet|viprit) nahi\b/iu;
const sizeCorrection = /\b(?:(?:no|not) |(?:not|don t|doesn t) (?:exert|apply|use) (?:any )?|neither (?:(?:skater|one) )?(?:exerts|applies|uses) )(?:more|greater|less) force\b|\b(?:zyada|jyada) force nahi\b|(?:ज़्यादा|ज्यादा|अधिक|कम) बल नहीं/giu;
const directionCorrection = /\bnot (?:in )?(?:the )?same direction\b|समान दिशा में नहीं|एक ही दिशा में नहीं/giu;

export const defaultTopic = {
  ...lesson,
  grade: 9,
  subject: 'physics',
  aliases: ['Newton’s Third Law', 'Newton third law', 'न्यूटन का तीसरा नियम', 'न्यूटन की तीसरी', 'Newton ka teesra law', 'Newton ka teesra', 'action reaction', 'क्रिया प्रतिक्रिया'],
  rubric: {
    additional: [{ id: 'separate-objects', match: /\b(?:act|acting) on (?:different|separate|distinct) (?:objects|bodies|people|skaters)\b|अलग अलग (?:वस्तुओं|लोगों) पर/u }],
    supportingClaim: /^(?:हर (?:स्केटर|व्यक्ति) पर दूसरे का बल लगता है|har (?:skater|person) par doosre ka force lagta hai|(?:haath aur wall|wall aur haath|dono skaters) ek doosre ko push karte hain|(?:the hand and (?:the )?wall|the two skaters) push (?:on )?each other)$/u,
    concepts: [
      { id: 'equal-force', accept: equalSize },
      { id: 'opposite-directions', accept: new RegExp(oppositeDirection.source + '|' + axisPairs, 'iu') },
    ],
    misconceptions: [
      { id: 'heavier', concepts: ['equal-force'], match: unequalSize, ignore: sizeCorrection, literal: true, retry: 'wallSize' },
      { id: 'direction', concepts: ['opposite-directions'], match: sameDirection, ignore: directionCorrection, literal: true, retry: 'wallDirection' },
      { id: 'sameObject', concepts: ['opposite-directions'], match: /\bon (?:the )?same (?:object|body|skater)\b|एक ही (?:वस्तु|चीज़) पर/u },
    ],
  },
  focus: { 'equal-force': 'missingDirection', 'opposite-directions': 'missingSize' },
  revision: {
    en: 'Draw the two force arrows for a hand pushing on a wall. Label the object that each arrow acts on.',
    hi: 'दीवार को धक्का देने वाले हाथ और दीवार पर लगने वाले बलों के दो तीर बनाइए।',
    hinglish: 'Wall ko push karne wale haath aur wall ke force arrows alag se draw karo.',
  },
};

export const topics = [physics[0], physics[1], defaultTopic, ...physics.slice(2), ...chemistry, ...biology, ...mathematics];
export const getTopic = (id) => topics.find((topic) => topic.id === id) || defaultTopic;
