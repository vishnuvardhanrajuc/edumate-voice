import { defineLesson } from './lesson-definition.js';
import { normalizeSpeech } from './language.js';
import { countEvidence, numberPattern, readNumber } from './quantity.js';

const answerTerm = '(?:x|y|वाई|एक्स|hypotenuse|diagonal|कर्ण)';
const standaloneNumber = new RegExp('^' + numberPattern + '$', 'u');
const mentionedValue = new RegExp('(?:^| )' + answerTerm + ' (?:(?:also|actually) )*(?:ki value |can be |could be |can equal |is |equals? (?:to )?)?(?:(?:also|actually) )*('
  + numberPattern + ')(?! (?:plus|minus|times|divided by) )(?= |$)', 'gu');

function value(id, digit) {
  return {
    id,
    verify(raw, answer, clauses) {
      const claims = [...answer.matchAll(mentionedValue)].map(([, number]) => readNumber(number));
      const units = id === 'hypotenuse-length' ? 'metres?|meters?|m|मीटर' : 'rupees?|रुपये';
      // Working steps mention many numbers. Only use stated results and quantities with matching units.
      const counts = [answer, ...clauses].map((clause) => countEvidence(clause, units, digit));
      if (id === 'solution') {
        const initial = normalizeSpeech(raw.split(/[,;]/u, 1)[0].replace(/[-−]\s*(?=\d|[०-९])/gu, ' minus '));
        if (standaloneNumber.test(initial)) claims.push(readNumber(initial));
        const chain = new RegExp('(?:^| )' + answerTerm + ' (' + numberPattern + ') minus (' + numberPattern
          + ') (' + numberPattern + ')(?= |$)', 'u').exec(answer);
        if (chain) {
          const [left, right, result] = chain.slice(1).map(readNumber);
          if (left - right === result) claims.push(result);
          else return { support: false, oppose: true };
        }
      }
      const result = new RegExp('(?:^| )(?:it is|it s|equals|gives|gives you|left with) (' + numberPattern + ')(?: |$)', 'u').exec(answer);
      if (!claims.length && result && id === 'solution') claims.push(readNumber(result[1]));
      return { support: claims.includes(digit) || counts.some(({ support }) => support),
        oppose: claims.some((number) => number !== digit) || counts.some(({ oppose }) => oppose) };
    },
  };
}

function roots(first, second) {
  const listed = new RegExp('^(' + numberPattern + ')(?= |$)', 'u');
  const rootLead = /^(?:(?:the )?(?:(?:two|both|possible) )?(?:roots?|solution set|solutions?|values?|answers?) (?:are |is |of [xy] are )?|(?:and )?(?:the )?(?:other(?: one| possible value)?|second (?:answer|root)) (?:is |equals )?|only one i can see(?: right now)? is )/u;
  const rootReference = new RegExp('(?:^| )(?:(?:works|zero|other) at|(?:ek answer|doosra)) (?:[xy] (?:equals? (?:to )?)?)?(' + numberPattern
    + ')|(?:^| )(' + numberPattern + ') (?:is (?:a|one) root|पर)(?= |$)', 'gu');
  const deniedRoot = new RegExp('(?:^| )(' + numberPattern + ') (?:(?:can ?not be|is not|isn t) (?:a |the )?(?:root|solution)|fails|doesn t work)(?= |$)', 'gu');
  const connector = /^(?:(?:[xy] |and |or |aur |ya |और |या |है |हैं |hai |equals? |equal |to |is |are |could be |can be |can equal ))+/u;

  function claimsFrom(clause) {
    let tail = clause.replace(rootLead, '').replace(connector, '');
    const found = [];
    while (tail) {
      const match = listed.exec(tail);
      if (!match) break;
      found.push(readNumber(match[1]));
      tail = tail.slice(match[1].length).trimStart().replace(connector, '');
    }
    for (const match of clause.matchAll(mentionedValue)) found.push(readNumber(match[1]));
    for (const match of clause.matchAll(rootReference)) found.push(readNumber(match[1] || match[2]));
    return found;
  }

  return [first, second].map((root, index) => ({
    id: index === 0 ? 'first-root' : 'second-root',
    verify(_raw, answer, clauses) {
      const entered = clauses.flatMap(claimsFrom);
      const additional = new RegExp('(?:^| )(?:also|another) (?:root (?:is|equals) |x (?:is |equals )?)?('
        + numberPattern + ')(?= |$)', 'gu');
      const extras = [...answer.matchAll(additional)].map(([, number]) => readNumber(number));
      const denied = [...answer.matchAll(deniedRoot)].map(([, number]) => readNumber(number));
      const deniesSet = /\b(?:not|never) (?:the )?(?:(?:possible|valid|actual) )?(?:roots?|solutions?)\b|\bneither\b.{0,40}\b(?:works|solution)\b|मूल नहीं/u.test(answer);
      const invalidExtra = [...entered, ...extras].some((candidate) => candidate !== first && candidate !== second);
      return { support: entered.includes(root) && (!deniesSet || clauses.length > 1) && !invalidExtra,
        oppose: denied.includes(root) || deniesSet || invalidExtra };
    },
  }));
}

function balance(term) {
  const operation = '(?:subtract|take away|take|remove|knock|minus)';
  const sides = '(?:both sides|each side|either side|the two sides|on the left and (?:on )?the right|on the left and the same ' + numberPattern + ' on the right)';
  const operandFirst = new RegExp(operation + ' (' + numberPattern + ')(?: off| away)? (?:from )?' + sides, 'gu');
  const sidesFirst = new RegExp('(?:dono (?:sides?|taraf)(?: se| ko)?|दोनों (?:तरफ|पक्षों|ओर)(?: से)?) (' + numberPattern
    + ') (?:subtract|ghata|hata|se kam|घटा|कम)', 'gu');
  const undoAddition = new RegExp('(?:[xy] plus ' + term + ' minus ' + term + ' \\d+ minus ' + term
    + '|(?:move|take) (?:the )?(?:' + term + '|three) to the other side as a minus)', 'u');
  // sides contains its own non-capturing number pattern.
  return {
    id: 'both-sides',
    verify(_raw, answer) {
      const operands = [...answer.matchAll(operandFirst), ...answer.matchAll(sidesFirst)].map(([, number]) => readNumber(number));
      const adds = /\b(?:add(?:ed)?|divide|multiply).{0,23}(?:both sides|each side|on the left)\b|दोनों.{0,16}(?:जोड़|जोड़)/u.test(answer);
      const adjustment = /\b(?:subtract|take away|minus).{0,24}(?:both sides|each side)\b|\bdono (?:sides?|taraf).{0,20}(?:subtract|ghata|hata)\b|दोनों (?:तरफ|पक्षों|ओर).{0,16}(?:घटा|कम)/u.test(answer);
      return { support: operands.includes(term) || !operands.length && (adjustment || undoAddition.test(answer)),
        oppose: adds || operands.some((number) => number !== term) || /\bonly (?:take|subtract|remove).{0,24}(?:left|right)\b/u.test(answer) };
    },
  };
}

function squareSum(a, b) {
  const squaredTotal = a * a + b * b;
  const number = '(' + numberPattern + ')';
  const verbalSum = new RegExp('(?:^| )' + number + '(?: ka)?( square)? plus ' + number
    + '(?: ka)?( square)? (?:is|equals|gives) ' + number + '(?= |$)', 'gu');
  function validates(left, right, sum, squared) {
    const [first, second] = [left, right].sort((x, y) => x - y);
    return sum === squaredTotal && (squared ? first === a && second === b : first === a * a && second === b * b);
  }
  return {
    id: 'add-the-squares',
    verify(raw, answer) {
      const digits = raw.replace(/[०-९]/gu, (digit) => String(digit.charCodeAt(0) - 0x966));
      const equations = [...digits.matchAll(/(?<![\d.])(\d+)(?:\s*(?:\^\s*2|²))?\s*\+\s*(\d+)(?:\s*(?:\^\s*2|²))?\s*=\s*(\d+(?:\.\d+)?)/gu)];
      const written = equations.map(([formula, left, right, sum]) => {
        const squares = (formula.match(/\^\s*2|²/gu) || []).length;
        return squares !== 1 && validates(Number(left), Number(right), Number(sum), squares === 2);
      });
      for (const [, left, leftSquare, right, rightSquare, sum] of answer.matchAll(verbalSum)) {
        written.push(Boolean(leftSquare) === Boolean(rightSquare)
          && validates(readNumber(left), readNumber(right), readNumber(sum), Boolean(leftSquare)));
      }
      const operandList = new RegExp('(?:^| )(' + numberPattern + ') (?:plus|and) (' + numberPattern + ')(?= |$)', 'u').exec(answer);
      const operandsCorrect = operandList && [readNumber(operandList[1]), readNumber(operandList[2])].sort((x, y) => x - y)
        .every((n, index) => n === [a * a, b * b][index]);
      const method = /\b(?:add|total|sum) (?:the )?(?:two )?(?:squares|squared legs)|\b(?:squares? (?:ka |ko )?(?:add|jodo|total)|square each (?:shorter )?side|each leg by itself|each short side times itself|sum of (?:the )?(?:two )?squares)\b|(?:वर्ग|square).{0,18}(?:जोड़|योग)|वर्गों का योग/u.test(answer);
      const formula = new RegExp(String.raw`\b${a}\s*(?:\^\s*2|²)\s*\+\s*${b}\s*(?:\^\s*2|²)`, 'u').test(digits);
      const spokenSquares = new RegExp('(?:^| )' + a + ' (?:ka )?square plus ' + b + ' (?:ka )?square', 'u').test(answer);
      return {
        support: written.includes(true) || !written.length && (method || formula || spokenSquares || Boolean(operandsCorrect)),
        oppose: written.includes(false) || /\b(?:without squaring|sum of the legs squared|(?:add|combine) (?:the )?(?:two )?(?:legs|lengths) directly|not (?:add|sum) the squares)\b|नहीं जोड़/u.test(answer),
      };
    },
  };
}

export const mathematics = [
  defineLesson({
    id: 'linear-equations', subject: 'math', grade: 9,
    aliases: ['linear equations', 'linear equation', 'one variable linear equation', 'रैखिक समीकरण', 'एक चर वाला समीकरण', 'raikhik samikaran', 'rekhik samikaran'],
    concepts: [value('solution', 5, ['five', 'paanch', 'panch', 'पाँच', 'पांच']), balance(3)],
    mistake: { id: 'changes-one-side-only', concepts: ['both-sides'], match: /^(?:one side|left side|एक तरफ)$|\b(?:only (?:one side|the left)|just the left|ek (?:side|taraf) (?:hi|se))\b|सिर्फ एक (?:तरफ|पक्ष)|केवल बाईं ओर/u },
    reassessment: { concepts: [value('solution', 6, ['six', 'chhe', 'chhah', 'छह', 'छः']), balance(2)] },
    transfer: [value('solution', 7, ['seven', 'saat', 'सात']), balance(4)],
    content: {
      en: { title: 'Linear Equations', objective: 'Isolate the unknown while keeping both sides equal.',
        introduction: 'A notebook and a 10-rupee pen cost 40 rupees together. If the notebook costs x rupees, x plus 10 equals 40. Subtract 10 from both sides, so x equals 30.',
        simpler: 'Treat an equation like a balance. Do the same operation to both sides.',
        alternative: 'If a samosa and a 5-rupee chutney cup cost 20 rupees together, subtract 5 from both sides to get a 15-rupee samosa.',
        question: 'Solve x plus 3 equals 8. What is x, and what should you do to both sides?',
        reassess: 'Solve y plus 2 equals 8. What is y, and how do you keep the equation balanced?',
        hint: 'Undo addition with subtraction, and keep equality by changing both sides equally.',
        feedback: 'Changing just one side breaks the equality. Subtract the same number from both sides.',
        revision: 'Invent a shopping equation of the form x plus a equals b. Solve it and substitute your answer to check.' },
      hi: { title: 'रैखिक समीकरण', objective: 'दोनों पक्ष बराबर रखते हुए अज्ञात राशि निकालें।',
        introduction: 'एक कॉपी और 10 रुपये के पेन की कुल कीमत 40 रुपये है। कॉपी के दाम को एक्स मानें। एक्स जोड़ 10 बराबर 40। दोनों तरफ से 10 घटाएँ तो एक्स 30 है।',
        simpler: 'समीकरण तराज़ू जैसा है। एक ही क्रिया दोनों तरफ करें।',
        alternative: 'समोसा और 5 रुपये की चटनी मिलाकर 20 रुपये हैं। दोनों पक्षों से 5 घटाएँ तो समोसा 15 रुपये का है।',
        question: 'एक्स जोड़ 3 बराबर 8। एक्स कितना है? दोनों पक्षों पर क्या करेंगे?',
        reassess: 'वाई जोड़ 2 बराबर 8। वाई कितना है और बराबरी कैसे बनाए रखेंगे?',
        hint: 'जोड़ को घटाकर हटाएँ। दोनों तरफ एक जैसा बदलाव करें।',
        feedback: 'सिर्फ एक पक्ष बदलने से बराबरी टूटती है। दोनों तरफ से एक ही संख्या घटाइए।',
        revision: 'खरीदारी पर अपना एक छोटा समीकरण बनाएँ। हल निकालकर वापस रखकर जाँचें।' },
      hinglish: { title: 'Linear equations', objective: 'Equation balanced rakhkar unknown nikaalo.',
        introduction: 'Notebook aur 10 rupaye ka pen milkar 40 ke hain. Notebook x ki hai, toh x plus 10 equals 40. Dono sides se 10 subtract karo, x 30 hai.',
        simpler: 'Equation ko balance samjho. Dono taraf same operation karo.',
        alternative: 'Samosa aur 5 ki chutney milkar 20 ki hai. Dono sides se 5 hatane par samosa 15 ka hai.',
        question: 'x plus 3 equals 8 solve karo. x kya hai aur dono sides par kya karoge?',
        reassess: 'y plus 2 equals 8 solve karo. y kya hai aur balance kaise rakhoge?',
        hint: 'Addition ko subtraction se undo karo. Dono taraf same change karo.',
        feedback: 'Ek side badalne se equality toot jaati hai. Dono sides se same number subtract karo.',
        revision: 'Shopping ka apna x plus a equals b example banao aur answer put karke check karo.' },
    },
  }),
  defineLesson({
    id: 'quadratic-equations', subject: 'math', grade: 10,
    supportingClaim: /^(?:(?:each|either) (?:value|root) makes (?:one|a) factor zero|either (?:factor|bracket) can be (?:the one that vanishes|zero)|(?:har value|dono values mein se har ek) ek (?:ek )?factor ko zero bana(?:ti|ta) hai|हर मान से एक गुणनखंड शून्य होता है)$/u,
    aliases: ['quadratic equations', 'quadratic equation', 'quadratics', 'द्विघात समीकरण', 'द्विघात', 'dvighat samikaran', 'dwigat samikaran'],
    concepts: roots(2, 3),
    mistake: { id: 'only-one-factor-can-be-zero', concepts: ['second-root'], match: /\b(?:only one (?:root|solution)|both factors (?:must|have to) be zero|sirf ek (?:root|solution))\b|सिर्फ एक (?:मूल|हल)|दोनों गुणनखंड शून्य/u },
    reassessment: { concepts: roots(4, 5) },
    transfer: roots(7, 9),
    content: {
      en: { title: 'Quadratic Equations', objective: 'Find both roots by using the zero-product rule.',
        introduction: 'The sides of a rectangular rangoli are x and x plus 3. Area 10 gives x squared plus 3x minus 10 equals zero. Its factors are x plus 5 and x minus 2. Either factor may be zero, so the algebraic roots are minus 5 and 2. Only 2 represents a length here.',
        simpler: 'If two factors multiply to zero, set each factor to zero separately and collect the solutions.',
        alternative: 'For y minus 1 times y minus 6 to be zero, y can be 1 or 6. One zero factor makes the product zero.',
        question: 'The product of x minus 2 and x minus 3 is zero. What are both possible values of x?',
        reassess: 'The product of y minus 4 and y minus 5 is zero. Give both possible values of y.',
        hint: 'Find what makes the first factor zero. Then do the same for the second factor.',
        feedback: 'The factors do not need to be zero together. Either zero factor makes the product zero.',
        revision: 'Expand x minus 1 times x minus 6 and then check both roots in the expanded equation.' },
      hi: { title: 'द्विघात समीकरण', objective: 'शून्य गुणनफल से दोनों मूल निकालें।',
        introduction: 'आयताकार रंगोली की भुजाएँ एक्स और एक्स जोड़ 3 हैं। क्षेत्रफल 10 से समीकरण बनता है। गुणनखंड एक्स जोड़ 5 और एक्स घटा 2 हैं। किसी एक के शून्य होने से गुणनफल शून्य है। मूल ऋण 5 और 2 हैं। लंबाई यहाँ केवल 2 हो सकती है।',
        simpler: 'गुणनफल शून्य हो तो हर गुणनखंड को बारी-बारी शून्य रखिए।',
        alternative: 'वाई घटा 1 और वाई घटा 6 का गुणनफल शून्य हो तो वाई 1 या 6 हो सकता है। एक शून्य गुणनखंड ही काफी है।',
        question: 'एक्स घटा 2 और एक्स घटा 3 का गुणनफल शून्य है। एक्स के दोनों मान बताइए।',
        reassess: 'वाई घटा 4 और वाई घटा 5 का गुणनफल शून्य है। वाई के दोनों मान बताइए।',
        hint: 'पहले गुणनखंड को शून्य करने वाला मान निकालें। दूसरे के लिए भी यही करें।',
        feedback: 'दोनों गुणनखंड साथ शून्य होने की ज़रूरत नहीं है। कोई भी एक शून्य हो तो गुणनफल शून्य है।',
        revision: 'एक्स घटा 1 और एक्स घटा 6 को गुणा करें। विस्तृत समीकरण में दोनों मूल रखकर जाँचें।' },
      hinglish: { title: 'Quadratic equations', objective: 'Zero-product rule se dono roots nikaalo.',
        introduction: 'Rectangular rangoli ki sides x aur x plus 3 hain. Area 10 se factors x plus 5 aur x minus 2 milte hain. Either factor zero ho sakta hai. Roots minus 5 aur 2 hain. Length ke liye sirf 2 chalega.',
        simpler: 'Product zero ho toh har factor ko alag se zero rakho aur roots likho.',
        alternative: 'y minus 1 times y minus 6 zero hai toh y 1 ya 6 ho sakta hai. Ek zero factor kaafi hai.',
        question: 'x minus 2 aur x minus 3 ka product zero hai. x ki dono values batao.',
        reassess: 'y minus 4 aur y minus 5 ka product zero hai. y ki dono values batao.',
        hint: 'Pehle first factor ko zero banao. Phir second factor par bhi wahi karo.',
        feedback: 'Dono factors ek saath zero hone ki zaroorat nahi. Ek bhi zero ho toh product zero hai.',
        revision: 'x minus 1 times x minus 6 expand karo aur dono roots put karke check karo.' },
    },
  }),
  defineLesson({
    id: 'pythagorean-theorem', subject: 'math', grade: 10,
    aliases: ['pythagorean theorem', 'pythagoras theorem', 'pythagoras', 'पाइथागोरस प्रमेय', 'पायथागोरस', 'पाइथागोरस', 'pythagoras ka theorem'],
    concepts: [value('hypotenuse-length', 5, ['five', 'paanch', 'panch', 'पाँच', 'पांच']), squareSum(3, 4)],
    mistake: { id: 'adds-lengths-directly', concepts: ['add-the-squares'], match: /\b(?:add (?:the )?(?:two )?(?:lengths|sides)(?: directly)?|(?:3 plus 4|5 plus 12)|seedha (?:add|jodo))\b|भुजाओं को सीधे जोड़|सीधे भुजाओं को जोड़/u },
    reassessment: { concepts: [value('hypotenuse-length', 13, ['thirteen', 'terah', 'तेरह']), squareSum(5, 12)] },
    transfer: [value('hypotenuse-length', 17, ['seventeen', 'satrah', 'सत्रह']), squareSum(8, 15)],
    content: {
      en: { title: 'Pythagorean Theorem', objective: 'Find the hypotenuse of a right triangle using squares.',
        introduction: 'A ladder, the wall and the ground form a right triangle. The ladder is the hypotenuse. Its length squared equals the sum of the squares of the two shorter sides.',
        simpler: 'Square each short side, add the squares, then take the square root.',
        alternative: 'A courtyard corner is a right angle. Walking 6 metres across and 8 along makes a diagonal of 10 metres, because 36 plus 64 equals 100.',
        question: 'A right triangle has short sides 3 and 4 metres. What is its hypotenuse and what do you add to find it?',
        reassess: 'The perpendicular sides of a ramp triangle are 5 and 12 metres. How long is the diagonal? Explain which values to add.',
        hint: 'Add squares, then take a square root. The longest side is opposite the right angle.',
        feedback: 'Adding lengths is the distance walked along both legs. Add their squares to find the square of the diagonal.',
        revision: 'Check whether a triangle with sides 7, 24 and 25 is right-angled.' },
      hi: { title: 'पाइथागोरस प्रमेय', objective: 'भुजाओं के वर्गों से कर्ण निकालें।',
        introduction: 'सीढ़ी, दीवार और ज़मीन से समकोण त्रिभुज बनता है। सीढ़ी कर्ण है। कर्ण का वर्ग बाकी दो भुजाओं के वर्गों के योग के बराबर है।',
        simpler: 'छोटी भुजाओं के वर्ग जोड़ें, फिर वर्गमूल लें।',
        alternative: 'आँगन का कोना समकोण है। दो दिशाओं में 6 और 8 मीटर जाएँ तो सीधी तिरछी दूरी 10 मीटर है, क्योंकि 36 और 64 जोड़कर 100 आता है।',
        question: 'समकोण त्रिभुज की छोटी भुजाएँ 3 और 4 मीटर हैं। कर्ण कितना है और क्या जोड़ेंगे?',
        reassess: 'ढलान वाले त्रिभुज की लंबवत भुजाएँ 5 और 12 मीटर हैं। तिरछी भुजा कितनी है? बताइए कौन से मान जोड़ेंगे।',
        hint: 'वर्ग जोड़ने के बाद वर्गमूल लें। कर्ण समकोण के सामने है।',
        feedback: 'लंबाइयाँ जोड़ने से दोनों भुजाओं पर चलने की दूरी मिलती है। कर्ण के वर्ग के लिए उनके वर्ग जोड़ें।',
        revision: 'जाँचिए कि 7, 24 और 25 भुजाओं वाला त्रिभुज समकोण है या नहीं।' },
      hinglish: { title: 'Pythagorean theorem', objective: 'Squares se right triangle ka hypotenuse nikaalo.',
        introduction: 'Ladder, wall aur ground right triangle banate hain. Ladder hypotenuse hai. Uska square baaki dono sides ke squares ka sum hai.',
        simpler: 'Short sides ke squares add karo, phir square root lo.',
        alternative: 'Aangan ka corner right angle hai. Do directions mein 6 aur 8 metres par diagonal 10 metres hai, kyunki 36 plus 64, 100 hai.',
        question: 'Right triangle ki short sides 3 aur 4 metres hain. Hypotenuse kitna hai aur kya add karoge?',
        reassess: 'Ramp triangle ki perpendicular sides 5 aur 12 metres hain. Diagonal kitna hai aur kya add karoge?',
        hint: 'Squares add karne ke baad square root lo. Hypotenuse right angle ke saamne hai.',
        feedback: 'Side lengths add karna dono taraf chalne ki distance hai. Diagonal ke square ke liye sides ke squares add karo.',
        revision: 'Check karo ki 7, 24 aur 25 sides wala triangle right-angled hai ya nahi.' },
    },
  }),
];
