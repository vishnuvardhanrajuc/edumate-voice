// Model answers are authored for the exact question pair. The second row is only needed when the result changes.
const answers = {
  'newtons-first-law': [[
    'It continues in the same direction at the same speed. A nonzero net force can change its velocity.',
    'वस्तु उसी चाल और दिशा में चलती रहेगी। अशून्य कुल बल उसका वेग बदल सकता है।',
    'Same speed aur direction mein chalti rahegi. Nonzero net force velocity badal sakti hai.',
  ]],
  'newtons-second-law': [[
    'The acceleration halves. At fixed net force, a = F/m, so twice the mass gives half the acceleration.',
    'त्वरण आधा हो जाएगा। a = F/m है। कुल बल वही रहे तो दोगुने द्रव्यमान से आधा त्वरण मिलता है।',
    'Acceleration half hogi. a = F/m, isliye same force par double mass ka matlab half acceleration hai.',
  ], [
    'The loaded trolley accelerates less. Acceleration is net force divided by mass.',
    'भरी ट्रॉली का त्वरण कम होगा। त्वरण कुल बल को द्रव्यमान से भाग देने पर मिलता है।',
    'Loaded trolley ki acceleration kam hogi. Acceleration net force divided by mass hai.',
  ]],
  'newtons-third-law': [[
    'The forces are equal in size and opposite in direction. Each skater feels the force from the other.',
    'दोनों बल बराबर हैं और उनकी दिशाएँ विपरीत हैं। हर स्केटर पर दूसरे का बल लगता है।',
    'Forces barabar aur opposite hain. Har skater par doosre ka force lagta hai.',
  ], [
    'The wall pushes on your hand with the same magnitude as your push on the wall, in the opposite direction.',
    'हाथ और दीवार एक दूसरे पर बराबर बल लगाते हैं। दोनों बलों की दिशाएँ उलटी हैं।',
    'Hand aur wall ek doosre par barabar force lagate hain, opposite directions mein.',
  ]],
  gravitation: [[
    'Toward Earth, with the same acceleration when air resistance is ignored.',
    'दोनों पृथ्वी की ओर गिरते हैं। हवा की रुकावट न हो तो दोनों का त्वरण बराबर है।',
    'Dono Earth ki taraf same acceleration se girte hain jab air resistance ignore karein.',
  ]],
  'ohms-law': [[
    'The current doubles. The resistance stays constant, as it does for this ohmic resistor at fixed temperature.',
    'धारा दोगुनी हो जाती है। प्रतिरोध स्थिर रहता है, जैसे इस ओमिक प्रतिरोधक में तापमान स्थिर है।',
    'Current double hota hai. Resistance same rehti hai, jaise fixed temperature par is ohmic resistor mein.',
  ]],
  'acids-bases-ph': [[
    'The sample is acidic. Its pH is below 7, the neutral value at room temperature.',
    'नमूना अम्लीय है। इसका पीएच 7 से कम है, जो कमरे के तापमान पर उदासीन मान है।',
    'Sample acidic hai. Iska pH 7 se neeche hai, jo room temperature par neutral value hai.',
  ]],
  'chemical-reactions': [[
    'The bubbles are evidence that gas formed. A chemical reaction produces one or more new substances here.',
    'बुलबुले गैस बनने का संकेत हैं। यहाँ रासायनिक अभिक्रिया में नया पदार्थ बनता है।',
    'Bubbles gas banne ka sign hain. Yahan chemical reaction mein naya substance bana hai.',
  ]],
  'atomic-structure': [[
    'Each neutral atom has eight electrons. The number of protons identifies the element.',
    'हर उदासीन परमाणु में आठ इलेक्ट्रॉन हैं। प्रोटॉन की संख्या से तत्व की पहचान होती है।',
    'Har neutral atom mein eight electrons hain. Proton count element batata hai.',
  ]],
  photosynthesis: [[
    'The leaf uses carbon dioxide and water to make glucose. Light supplies energy and chlorophyll captures that energy.',
    'पत्ती कार्बन डाइऑक्साइड और पानी से ग्लूकोज़ बनाती है। प्रकाश ऊर्जा देता है और क्लोरोफिल उस ऊर्जा को सोखता है।',
    'Leaf carbon dioxide aur paani se glucose banati hai. Light energy deti hai aur chlorophyll use capture karta hai.',
  ]],
  'human-respiration': [[
    'In aerobic respiration, cells use oxygen to break down glucose and release usable energy.',
    'वायवीय श्वसन में कोशिकाएँ ऑक्सीजन की मदद से ग्लूकोज़ तोड़ती हैं और उपयोगी ऊर्जा पाती हैं।',
    'Aerobic respiration mein cells oxygen ki help se glucose tod kar usable energy paate hain.',
  ]],
  'cell-structure': [[
    'The nucleus holds DNA. The selectively permeable membrane controls what enters and leaves the cell.',
    'केंद्रक में डीएनए होता है। चयनात्मक झिल्ली तय करती है कि कौन से पदार्थ अंदर या बाहर जा सकते हैं।',
    'Nucleus mein DNA hota hai. Selectively permeable membrane control karti hai ki kya andar ya bahar ja sakta hai.',
  ]],
  heredity: [[
    'In this example, the Tt plant is tall. It may pass the recessive t allele to offspring.',
    'इस उदाहरण में Tt पौधा लंबा है। वह अप्रभावी t एलील अपनी संतान को दे सकता है।',
    'Is example mein Tt plant tall hai. Plant recessive allele offspring ko pass kar sakta hai.',
  ]],
  'linear-equations': [[
    'x = 5. Subtract 3 from both sides of x + 3 = 8.',
    'x = 5 है। x + 3 = 8 के दोनों पक्षों से 3 घटाएँ।',
    'x = 5. x + 3 = 8 ki dono sides se 3 subtract karo.',
  ], [
    'y = 6. Subtract 2 from both sides of y + 2 = 8.',
    'y = 6 है। y + 2 = 8 के दोनों पक्षों से 2 घटाएँ।',
    'y = 6. y + 2 = 8 ki dono sides se 2 subtract karo.',
  ]],
  'quadratic-equations': [[
    'x = 2 or x = 3. Each value makes one factor zero.',
    'x = 2 या x = 3 है। हर मान से एक गुणनखंड शून्य होता है।',
    'x = 2 ya x = 3. Dono values mein se har ek ek factor ko zero banati hai.',
  ], [
    'y = 4 or y = 5. Each value makes one factor zero.',
    'y = 4 या y = 5 है। हर मान से एक गुणनखंड शून्य होता है।',
    'y = 4 ya y = 5. Har value ek factor ko zero banati hai.',
  ]],
  'pythagorean-theorem': [[
    'The hypotenuse is 5 metres. Add the squared legs, 9 + 16 = 25, then take the square root.',
    'कर्ण 5 मीटर है। भुजाओं के वर्ग जोड़ें, 9 + 16 = 25, फिर वर्गमूल लें।',
    'Hypotenuse 5 metre hai. Legs ke squares add karo, 9 + 16 = 25, phir square root lo.',
  ], [
    'The hypotenuse is 13 metres. Add the squared legs, 25 + 144 = 169, then take the square root.',
    'कर्ण 13 मीटर है। भुजाओं के वर्ग जोड़ें, 25 + 144 = 169, फिर वर्गमूल लें।',
    'Hypotenuse 13 metre hai. Legs ke squares add karo, 25 + 144 = 169, phir square root lo.',
  ]],
};

const languageIndex = { en: 0, hi: 1, hinglish: 2 };

const transferAnswers = {
  'newtons-third-law': [
    'The swimmer pushes backward on the water, and the water pushes forward on the swimmer. The forces are equal in magnitude and point in opposite directions.',
    'तैराक पानी को पीछे धकेलता है। पानी तैराक को आगे धकेलता है। दोनों बल बराबर हैं और उनकी दिशाएँ विपरीत हैं।',
    'Swimmer paani ko backward push karta hai aur paani swimmer ko forward push karta hai. Forces barabar aur opposite hain.',
  ],
  'linear-equations': [
    'The notebook costs ₹7. Subtract 4 from both sides, so x = 7.',
    'कॉपी 7 रुपये की है। दोनों पक्षों से 4 घटाएँ तो x = 7।',
    'Notebook ₹7 ki hai. Dono sides se 4 subtract karo, toh x = 7.',
  ],
  'quadratic-equations': [
    'x = 7 or x = 9. Each value makes one factor zero.',
    'x = 7 या x = 9 है। हर मान से एक गुणनखंड शून्य होता है।',
    'x = 7 ya x = 9. Har value ek factor ko zero banati hai.',
  ],
  'pythagorean-theorem': [
    'The diagonal is 17 metres. Add the squares, 64 + 225 = 289, then take the square root.',
    'कर्ण 17 मीटर है। वर्ग जोड़ें, 64 + 225 = 289, फिर वर्गमूल लें।',
    'Hypotenuse 17 metre hai. Squares add karo, 64 + 225 = 289, phir square root lo.',
  ],
};

export function modelAnswer(topicId, variant, language) {
  const variants = answers[topicId];
  const transfer = variant === 'transfer' && transferAnswers[topicId];
  return (transfer || variants[variant === 'reassessment' ? 1 : 0] || variants[0])[languageIndex[language]];
}
