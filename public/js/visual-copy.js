const copy = {
  hi: {
    left: 'बायाँ स्केटर', right: 'दायाँ स्केटर', hand: 'हाथ', wall: 'दीवार', swimmer: 'तैराक', net: 'कुल',
    light: 'प्रकाश', carbon: 'कार्बन डाइऑक्साइड', water: 'पानी', glucose: 'ग्लूकोज़', oxygen: 'ऑक्सीजन निकलती है',
    acidic: 'अम्लीय', neutral: 'उदासीन', basic: 'क्षारीय',
    'newtons-third-law': {
      title: 'एक धक्का, दो बल', controls: ['हर वस्तु पर बल (N)'],
      detail: (s) => s.wall ? 'दीवार हाथ को बाईं ओर और हाथ दीवार को दाईं ओर धकेलता है।'
        : s.swimming ? 'तैराक पानी को पीछे और पानी तैराक को आगे धकेलता है।' : 'दायाँ स्केटर बाएँ को बाईं ओर और बायाँ स्केटर दाएँ को दाईं ओर धकेलता है।',
      summary: (s) => 'अलग-अलग वस्तुओं पर उलटी दिशाओं में ' + s.force + ' N के बल एक साथ लगते हैं।',
    },
    'newtons-second-law': {
      title: 'त्वरण कैसे बदलता है?', controls: ['कुल बल (N)', 'द्रव्यमान (kg)'],
      detail: () => 'त्वरण के लिए कुल बल को द्रव्यमान से भाग दें।',
      summary: (s, n) => 'त्वरण = ' + n(s.acceleration) + ' m/s²।',
    },
    'ohms-law': {
      title: 'परिपथ में बदलाव करें', controls: ['वोल्टेज (V)', 'प्रतिरोध (Ω)'],
      detail: () => 'स्थिर तापमान पर इस प्रतिरोधक की धारा वोल्टेज को प्रतिरोध से भाग देने पर मिलती है।',
      summary: (s, n) => 'धारा = ' + n(s.current) + ' A।',
    },
    photosynthesis: {
      title: 'पत्ती क्या लेती और बनाती है?', controls: ['प्रकाश है', 'पानी है'],
      detail: () => 'हरी पत्ती प्रकाश, पानी और कार्बन डाइऑक्साइड से शर्करा बनाती है। ऑक्सीजन निकलती है। यहाँ कार्बन डाइऑक्साइड हमेशा उपलब्ध है।',
      summary: (s) => s.active ? 'पत्ती ग्लूकोज़ बना सकती है और ऑक्सीजन छोड़ सकती है।'
        : s.light ? 'पानी के बिना यहाँ शर्करा नहीं बनती।' : 'प्रकाश के बिना यहाँ प्रकाश संश्लेषण नहीं होता।',
    },
    'pythagorean-theorem': {
      title: 'कर्ण की लंबाई निकालें', controls: ['पहली भुजा (m)', 'दूसरी भुजा (m)'],
      detail: () => 'समकोण त्रिभुज में कर्ण का वर्ग बाकी दो भुजाओं के वर्गों का योग है।',
      summary: (s, n) => 'कर्ण ' + n(s.hypotenuse) + ' m है। ' + s.a ** 2 + ' + ' + s.b ** 2 + ' = ' + (s.a ** 2 + s.b ** 2) + '।',
    },
    'acids-bases-ph': {
      title: 'पीएच पैमाना पढ़ें', controls: ['पीएच'],
      detail: () => '25 °C पर जलीय घोल का पीएच 7 से नीचे अम्लीय और 7 से ऊपर क्षारीय होता है।',
      summary: (s) => 'पीएच ' + s.ph + ' ' + copy.hi[s.category] + ' है।',
    },
  },
  hinglish: {
    left: 'Left skater', right: 'Right skater', hand: 'Haath', wall: 'Wall', swimmer: 'Swimmer', net: 'net',
    light: 'Light energy', carbon: 'Carbon dioxide', water: 'Paani', glucose: 'Glucose', oxygen: 'Oxygen nikalti hai',
    acidic: 'acidic', neutral: 'neutral', basic: 'basic',
    'newtons-third-law': {
      title: 'Ek push, do forces', controls: ['Har object par force (N)'],
      detail: (s) => s.wall ? 'Wall haath ko left aur haath wall ko right push karta hai.'
        : s.swimming ? 'Swimmer paani ko peeche aur paani swimmer ko aage push karta hai.' : 'Right skater left wale ko left aur left skater right wale ko right push karta hai.',
      summary: (s) => 'Alag objects par ' + s.force + ' N ki force opposite directions mein saath lagti hai.',
    },
    'newtons-second-law': {
      title: 'Acceleration kaise badalta hai?', controls: ['Net force (N)', 'Mass (kg)'],
      detail: () => 'Net force ko mass se divide karke acceleration nikaalo.',
      summary: (s, n) => 'Acceleration = ' + n(s.acceleration) + ' m/s².',
    },
    'ohms-law': {
      title: 'Circuit mein change karo', controls: ['Voltage (V)', 'Resistance (Ω)'],
      detail: () => 'Same temperature par is resistor ka current voltage divided by resistance hai.',
      summary: (s, n) => 'Current = ' + n(s.current) + ' A.',
    },
    photosynthesis: {
      title: 'Leaf kya leti aur banati hai?', controls: ['Light hai', 'Paani hai'],
      detail: () => 'Green leaf light, water aur carbon dioxide se sugar banati hai aur oxygen release karti hai. Is model mein carbon dioxide hai.',
      summary: (s) => s.active ? 'Leaf glucose bana sakti hai aur oxygen release kar sakti hai.'
        : s.light ? 'Paani ke bina is model mein sugar nahi banti.' : 'Light ke bina is model mein photosynthesis nahi hota.',
    },
    'pythagorean-theorem': {
      title: 'Hypotenuse ki length nikaalo', controls: ['Pehli side (m)', 'Doosri side (m)'],
      detail: () => 'Right triangle mein hypotenuse ka square baaki sides ke squares ka sum hai.',
      summary: (s, n) => 'Hypotenuse ' + n(s.hypotenuse) + ' m hai. ' + s.a ** 2 + ' + ' + s.b ** 2 + ' = ' + (s.a ** 2 + s.b ** 2) + '.',
    },
    'acids-bases-ph': {
      title: 'pH scale padho', controls: ['pH'],
      detail: () => '25 °C par aqueous solution ka pH 7 se neeche acidic aur 7 se upar basic hai.',
      summary: (s) => 'pH ' + s.ph + ' ' + s.category + ' hai.',
    },
  },
};
export const visualCopy = (language) => copy[language] || {};
