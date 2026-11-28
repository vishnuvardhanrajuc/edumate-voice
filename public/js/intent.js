export function normalizeText(input) {
  return input.normalize('NFKC').toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/gu, '')
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/[०-९]/gu, (digit) => String(digit.codePointAt(0) - 0x0966))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

const newton = new Set(['newton', 'niyutan', 'nyuton', 'न्यूटन', 'न्युटन', 'न्यूटोन', 'न्यूटेन', 'नियूटन']);
const third = new Set(['third', '3rd', 'teesra', 'teesri', 'teesre', 'tisra', 'tisri', 'tisre',
  '3रा', '3री', '3रे', 'तीसरा', 'तीसरी', 'तीसरे', 'तृतीय', 'थर्ड']);
const thirdLawOrdinal = new Set([...third, '3']);
const law = new Set(['law', 'laws', 'niyam', 'niyama', 'नियम', 'नियमों', 'लॉ']);
const action = new Set(['action', 'kriya', 'क्रिया', 'एक्शन', 'ऐक्शन', 'एकशन']);
const reaction = new Set(['reaction', 'pratikriya', 'प्रतिक्रिया', 'प्रतिक्रिये', 'रिएक्शन', 'रिएकशन', 'रीएक्शन']);
const differentOrdinal = new Set(['first', 'second', 'fourth', '1st', '2nd', '4th', '1', '2', '4',
  'pehla', 'dusra', 'doosra', 'chautha', 'पहला', 'पहली', 'प्रथम', 'दूसरा', 'दूसरी', 'द्वितीय',
  'चौथा', 'फर्स्ट', 'सेकंड']);
const otherLawTopic = new Set(['thermodynamics', 'thermodynamic', 'kepler', 'केप्लर', 'ऊष्मागतिकी', 'ushmagatiki']);
const connectors = new Set(['s', 'ka', 'ki', 'ke', 'the', 'and', 'aur', 'का', 'की', 'के', 'और']);
const topicWords = new Set([...newton, ...thirdLawOrdinal, ...law, ...action, ...reaction,
  ...connectors, 'of', 'motion', 'गति']);
const startWords = /^(?:(?:please )?start(?: (?:the )?lesson)?|(?:lesson )?(?:shuru|शुरू)(?: (?:karo|karein|करो|करें))?|पाठ शुरू(?: करो| करें)?)$/u;
const genericRequest = /^(?:(?:please |can you )?explain|what is|kya hai|क्या है|(?:samjhao|samjha do|batao|समझाओ|समझा दो|बताओ|बताइए)(?: please)?|(?:the )?law|niyam|नियम)$/u;
const requestWords = /\b(?:explain|repeat|tell me about|teach me|what is|samjhaao|samjhao|samjha do|samjhaiye|batao)\b|क्या है|समझाओ|समझा दो|समझाइए|बताओ/u;
const rejectsTopic = /\bnot (?:newton|(?:the )?third law|action reaction)\b|\b(?:law|niyam) nahi(?:n)?\b|नियम नहीं/u;

export const isLessonStart = (input) => startWords.test(normalizeText(input));

function hasPair(tokens, left, right) {
  return tokens.some((token, index) => {
    if (!left.has(token)) return false;
    const next = tokens.slice(index + 1, index + 4).find((word) => !connectors.has(word));
    return right.has(next);
  });
}

function oneEdit(word, target) {
  if (!/^[a-z]{4,9}$/u.test(word) || Math.abs(word.length - target.length) > 1) return false;
  const first = [...word].findIndex((letter, index) => letter !== target[index]);
  if (first === -1) return target.length === word.length + 1;
  const left = word.slice(first);
  const right = target.slice(first);
  if (left.length < right.length) return left === right.slice(1);
  if (left.length > right.length) return left.slice(1) === right;
  return left.slice(1) === right.slice(1)
    || (left[0] === right[1] && left[1] === right[0] && left.slice(2) === right.slice(2));
}

function nearMiss(tokens, cue, spellings) {
  for (const [index, token] of tokens.entries()) {
    if (!cue.has(token)) continue;
    const before = tokens.slice(Math.max(0, index - 3), index).reverse().find((word) => !connectors.has(word));
    const after = tokens.slice(index + 1, index + 4).find((word) => !connectors.has(word));
    if ([before, after].some((word) => word && spellings.some((spelling) => oneEdit(word, spelling)))) return true;
  }
  return false;
}

export function detectTopicIntent(input) {
  const text = normalizeText(input);
  const tokens = text.split(' ');
  const fragment = third.has(tokens.at(-1)) && hasPair(tokens, newton, third);
  const target = fragment || hasPair(tokens, thirdLawOrdinal, law)
    || hasPair(tokens, action, reaction) || hasPair(tokens, reaction, action) || startWords.test(text);
  const differentLaw = hasPair(tokens, differentOrdinal, law) || hasPair(tokens, newton, differentOrdinal)
    || hasPair(tokens, differentOrdinal, third) || hasPair(tokens, third, differentOrdinal);

  if (tokens.some((word) => otherLawTopic.has(word)) || (target && rejectsTopic.test(text))) return 'off-topic';
  if (differentLaw) return target ? 'clarify' : 'off-topic';
  if (target) return 'teach';
  if (tokens.some((word) => newton.has(word))
    || tokens.length === 1 && tokens.some((word) => third.has(word) || action.has(word) || reaction.has(word))
    || nearMiss(tokens, third, ['newton'])
    || nearMiss(tokens, law, ['third', 'teesra', 'teesri', 'tisra'])
    || nearMiss(tokens, action, ['reaction'])
    || nearMiss(tokens, reaction, ['action'])) return 'clarify';
  return genericRequest.test(text) ? 'incomplete' : 'off-topic';
}

export function topicConfirmation(input) {
  const text = normalizeText(input);
  if (/^(?:yes|yes please|yeah|haan|han|ha|ji haan|हाँ|हां|जी हाँ|जी हां|वही|हां वही|हाँ वही)$/u.test(text)) return 'yes';
  if (/^(?:no|no thanks|nope|nahi|nahin|नहीं|नही)$/u.test(text)) return 'no';
  return null;
}

export function requestsExplanation(input) {
  const text = normalizeText(input);
  if (/^(?:repeat(?: (?:that|please))?|(?:explain (?:it )?)?again(?: please)?|(?:phir|fir) se(?: samjhao)?|dobara(?: samjhao)?|फिर से(?: समझाओ)?|दोबारा(?: समझाओ)?)$/u.test(text)) return true;
  return (requestWords.test(text) || text.split(' ').every((word) => topicWords.has(word)))
    && detectTopicIntent(text) === 'teach';
}
