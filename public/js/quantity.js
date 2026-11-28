const words = [
  'zero shunya शून्य', 'one ek एक', 'two do दो', 'three teen तीन', 'four char chaar चार',
  'five paanch panch पाँच पांच', 'six chhe chhah छह छः', 'seven saat सात', 'eight aath आठ',
  'nine nau नौ', 'ten das दस', 'eleven gyarah ग्यारह', 'twelve barah बारह', 'thirteen terah तेरह',
  'fourteen chaudah चौदह', 'fifteen pandrah पंद्रह', 'sixteen solah सोलह', 'seventeen satrah सत्रह',
  'eighteen atharah अठारह', 'nineteen unnis उन्नीस', 'twenty bees बीस',
];
const values = new Map(words.flatMap((group, value) => group.split(' ').map((word) => [word, value])));
values.set('twenty five', 25);
export const numberPattern = '(?:(?:minus|negative|ऋण|माइनस) )?(?:\\d+(?: decimal \\d+)?|twenty five|' + [...values.keys()].filter((word) => !word.includes(' ')).join('|') + ')';

export function readNumber(phrase) {
  const sign = /^(?:minus|negative|ऋण|माइनस) /u;
  const unsigned = phrase.replace(sign, '');
  const value = values.get(unsigned) ?? Number(unsigned.replace(' decimal ', '.'));
  return sign.test(phrase) ? -value : value;
}

// An explicit count with units, or a bare number in a count question.
export function countEvidence(answer, units, expected) {
  const count = new RegExp('(?:^| )(' + numberPattern + ') (?:' + units + ')(?= |$)|(?:^| )(?:' + units
    + ') (?:are |is |equals )?(' + numberPattern + ')(?= |$)', 'gu');
  const negated = /(?:^| )(?:not|never|no|isn t|aren t)(?: (?:any|exactly|have|has|the))? $/u;
  const claims = [];
  const denied = [];
  for (const match of answer.matchAll(count)) {
    const number = readNumber(match[1] || match[2]);
    const prior = answer.slice(0, match.index + (match[0].startsWith(' ') ? 1 : 0));
    (negated.test(prior) ? denied : claims).push(number);
  }
  if (new RegExp('^' + numberPattern + '$', 'u').test(answer)) claims.push(readNumber(answer));
  return { support: claims.includes(expected), oppose: denied.includes(expected) || claims.some((value) => value !== expected) };
}
