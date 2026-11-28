const labels = {
  'constant-velocity': ['Constant velocity with zero net force', 'शून्य कुल बल पर समान वेग', 'Zero net force par same velocity'],
  'net-force-changes-motion': ['A net force changes velocity', 'कुल बल से वेग में बदलाव', 'Net force se velocity change'],
  'greater-mass-less-acceleration': ['More mass gives less acceleration at fixed force', 'समान बल पर अधिक द्रव्यमान से कम त्वरण', 'Same force par zyada mass, kam acceleration'],
  'force-divided-by-mass': ['Acceleration as force divided by mass', 'बल को द्रव्यमान से भाग देकर त्वरण', 'Force ko mass se divide karke acceleration'],
  'equal-force': ['Equal force magnitudes', 'दोनों बलों का बराबर परिमाण', 'Forces ka barabar magnitude'],
  'opposite-directions': ['Opposite force directions', 'बलों की विपरीत दिशाएँ', 'Forces ki opposite directions'],
  'downward-gravity': ['Gravity acts toward Earth', 'गुरुत्व का त्वरण पृथ्वी की ओर', 'Gravity ka acceleration Earth ki taraf'],
  'same-free-fall-acceleration': ['Equal acceleration in free fall', 'निर्वात में गिरती वस्तुओं का समान त्वरण', 'Free fall mein same acceleration'],
  'current-doubles': ['Current doubles when voltage doubles', 'दोगुने वोल्टेज पर दोगुनी धारा', 'Double voltage par double current'],
  'constant-resistance': ['Constant resistance', 'स्थिर प्रतिरोध', 'Constant resistance'],
  'lower-ph-acidic': ['Acidity at low pH', 'कम पीएच पर अम्लीय नमूना', 'Low pH par acidic sample'],
  'below-neutral': ['pH below the neutral value', 'उदासीन मान से कम पीएच', 'Neutral value se kam pH'],
  'new-substance': ['Formation of a new substance', 'नए पदार्थ का बनना', 'Naya substance banna'],
  'gas-evidence': ['Bubbles as evidence of gas formation', 'गैस बनने के संकेत के रूप में बुलबुले', 'Gas banne ka sign, bubbles'],
  'electron-count': ['Electron count in a neutral atom', 'उदासीन परमाणु में इलेक्ट्रॉन की संख्या', 'Neutral atom mein electron count'],
  'element-by-protons': ['Proton count identifies the element', 'प्रोटॉन की संख्या से तत्व की पहचान', 'Proton count se element ki pehchaan'],
  'carbon-dioxide': ['Carbon dioxide as a raw material', 'कच्चे पदार्थ के रूप में कार्बन डाइऑक्साइड', 'Raw material ke roop mein carbon dioxide'],
  water: ['Water as a raw material', 'कच्चे पदार्थ के रूप में पानी', 'Raw material ke roop mein paani'],
  'makes-sugar': ['Sugar as a photosynthesis product', 'प्रकाश संश्लेषण से शर्करा बनती है', 'Photosynthesis se sugar banti hai'],
  'uses-oxygen': ['Oxygen in aerobic respiration', 'वायवीय श्वसन में ऑक्सीजन', 'Aerobic respiration mein oxygen'],
  'breaks-down-glucose': ['Glucose as cell fuel', 'कोशिका के ईंधन के रूप में ग्लूकोज़', 'Cell ke fuel ke roop mein glucose'],
  'releases-energy-in-cells': ['Usable energy from respiration', 'श्वसन से उपयोगी ऊर्जा', 'Respiration se usable energy'],
  'nucleus-has-dna': ['DNA in the nucleus', 'केंद्रक में डीएनए', 'Nucleus mein DNA'],
  'membrane-controls-exchange': ['Selective exchange across the membrane', 'झिल्ली से चुनिंदा पदार्थों का आना-जाना', 'Membrane se selective entry aur exit'],
  'heterozygote-shows-dominant': ['The Tt plant is tall', 'Tt पौधा लंबा होता है', 'Tt plant tall hota hai'],
  'recessive-allele-can-pass': ['The recessive allele can be inherited', 'संतान को अप्रभावी एलील मिल सकता है', 'Offspring ko recessive allele mil sakta hai'],
  solution: ['The equation’s solution', 'समीकरण का सही हल', 'Equation ka solution'],
  'both-sides': ['The same operation on both sides', 'दोनों पक्षों पर एक जैसी क्रिया', 'Dono sides par same operation'],
  'first-root': ['The first root', 'पहला मूल', 'Pehla root'],
  'second-root': ['The second root', 'दूसरा मूल', 'Doosra root'],
  'hypotenuse-length': ['The hypotenuse length', 'कर्ण की लंबाई', 'Hypotenuse ki length'],
  'add-the-squares': ['The sum of the squared legs', 'छोटी भुजाओं के वर्गों का योग', 'Short sides ke squares ka sum'],
  'zero-force-not-zero-motion': ['Zero net force can coexist with motion', 'कुल बल शून्य होने पर भी गति हो सकती है', 'Zero net force par bhi motion ho sakta hai'],
  'light-energy': ['Light supplies energy', 'प्रकाश से ऊर्जा मिलती है', 'Light energy deti hai'],
  'chlorophyll-pigment': ['Chlorophyll is a pigment', 'क्लोरोफिल एक वर्णक है', 'Chlorophyll ek pigment hai'],
  'current-rises': ['Current increases', 'धारा बढ़ती है', 'Current badhta hai'],
  'separate-objects': ['The forces act on separate objects', 'बल अलग-अलग वस्तुओं पर लगते हैं', 'Forces alag objects par lagti hain'],
};

export function conceptLabel(id, language) {
  return labels[id]?.[{ en: 0, hi: 1, hinglish: 2 }[language]];
}

export function acknowledgeEvidence(evidence, language) {
  const concepts = evidence.map((id) => conceptLabel(id, language)).filter(Boolean);
  if (!concepts.length) return '';
  const list = new Intl.ListFormat(language === 'hi' ? 'hi-IN' : 'en-IN').format(concepts);
  return ({
    en: 'You’ve identified part of it. ' + list + '.',
    hi: 'आपने जवाब का एक हिस्सा सही बताया। ' + list + '।',
    hinglish: 'Aapne ek hissa sahi bataya. ' + list + '.',
  })[language];
}
