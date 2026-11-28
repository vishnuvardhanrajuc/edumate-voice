// Contexts here use the same concepts as the authored reassessment.
const prompts = {
  'newtons-first-law': [
    'A puck is sliding east on ideal frictionless ice with zero net force. Describe how it moves and what could make it turn.',
    'घर्षण रहित बर्फ पर एक पक पूर्व की ओर फिसल रही है। उस पर कुल बल शून्य है। उसकी गति और दिशा बदलने के लिए ज़रूरी बल बताइए।',
    'Frictionless ice par puck east ki taraf slide kar rahi hai aur net force zero hai. Uska motion batao aur woh turn kaise kar sakti hai?',
  ],
  'newtons-second-law': [
    'Two supply crates get the same net push. One has twice the mass. Compare its acceleration and explain how to calculate it.',
    'दो बक्सों पर समान कुल बल लगता है। एक का द्रव्यमान दोगुना है। उसके त्वरण की तुलना करें और गणना का तरीका बताइए।',
    'Do crates par same net force hai. Ek ka mass double hai. Uska acceleration compare karo aur calculation batao.',
  ],
  'newtons-third-law': [
    'A swimmer pushes the pool water backward. Compare the size and directions of the swimmer’s push and the water’s push.',
    'तैराक पानी को पीछे धकेलता है। तैराक और पानी के लगाए बलों का परिमाण और दिशा बताइए।',
    'Swimmer paani ko peeche push karta hai. Swimmer aur paani ki forces ka size aur direction compare karo.',
  ],
  gravitation: [
    'A stone and a seed are dropped side by side in an evacuated tube near Earth. In what direction do they accelerate, and how do the rates compare?',
    'पृथ्वी के पास निर्वात नली में पत्थर और बीज साथ छोड़ते हैं। उनका त्वरण किस दिशा में है और दोनों के त्वरण की तुलना क्या है?',
    'Earth ke paas vacuum tube mein stone aur seed saath drop hote hain. Accelerations ki direction aur comparison batao.',
  ],
  'ohms-law': [
    'In a circuit test an ohmic resistor goes from 2 to 4 volts. How does its current change, and which quantity has to stay fixed?',
    'एक ओमिक प्रतिरोधक का वोल्टेज 2 से 4 वोल्ट होता है। धारा कैसे बदलेगी और कौन सी राशि स्थिर रहेगी?',
    'Ohmic resistor ka voltage 2 se 4 volt hua. Current kaise badlega aur kya fixed rehna chahiye?',
  ],
  'acids-bases-ph': [
    'A sealed juice sample measures pH 5 at room temperature. Classify it and compare its pH with neutral water.',
    'कमरे के तापमान पर जूस का पीएच 5 है। उसका प्रकार बताइए और उदासीन पानी के पीएच से तुलना करें।',
    'Room temperature par juice ka pH 5 hai. Type batao aur neutral water se compare karo.',
  ],
  'chemical-reactions': [
    'A piece of chalk fizzes in vinegar. What do the bubbles suggest, and what needs to form for this to be a chemical reaction?',
    'सिरके में चॉक डालने पर बुलबुले दिखते हैं। वे क्या बताते हैं और रासायनिक अभिक्रिया में क्या बनना चाहिए?',
    'Vinegar mein chalk se bubbles aate hain. Bubbles kya suggest karte hain aur chemical reaction mein kya banna chahiye?',
  ],
  'atomic-structure': [
    'A neutral atom changes from eight neutrons to ten, with eight protons throughout. How many electrons does it have and what determines its element?',
    'एक उदासीन परमाणु में न्यूट्रॉन आठ से दस हो जाते हैं और प्रोटॉन आठ रहते हैं। इलेक्ट्रॉन कितने हैं और तत्व की पहचान कैसे होगी?',
    'Neutral atom mein neutrons eight se ten ho gaye aur protons eight hi hain. Electrons kitne hain aur element kaise pata chalega?',
  ],
  photosynthesis: [
    'A tomato plant grows in sunlight in a greenhouse. What gas from the air and liquid from the roots are raw materials, and what food do the leaves make?',
    'ग्रीनहाउस में टमाटर के पौधे को धूप मिलती है। हवा से कौन सी गैस और जड़ों से कौन सा तरल कच्चे पदार्थ हैं और पत्तियाँ कौन सा भोजन बनाती हैं?',
    'Greenhouse mein tomato plant ko sunlight milti hai. Air ki kaunsi gas aur roots ka kaunsa liquid raw materials hain, aur leaves kya food banati hain?',
  ],
  'human-respiration': [
    'While you pedal a bicycle, which gas and fuel do your leg cells use in aerobic respiration, and what useful result do they get?',
    'साइकिल चलाते समय पैरों की कोशिकाएँ वायवीय श्वसन में कौन सी गैस और ईंधन लेती हैं और उन्हें क्या मिलता है?',
    'Cycle chalate waqt leg cells aerobic respiration mein kaunsi gas aur fuel use karti hain aur unhe kya milta hai?',
  ],
  'cell-structure': [
    'Think about a living onion cell. Where and in what form is the nucleus’s genetic information stored, and how does the cell membrane regulate exchange?',
    'प्याज़ की जीवित कोशिका में केंद्रक की आनुवंशिक जानकारी किस रूप में रहती है और झिल्ली पदार्थों का आना-जाना कैसे संभालती है?',
    'Living onion cell mein nucleus ki genetic information kis form mein hoti hai aur membrane entry aur exit kaise control karti hai?',
  ],
  heredity: [
    'A nursery selects a pea plant with genotype Tt. Would it appear tall or short, and could one of its offspring inherit the small t from it?',
    'नर्सरी में Tt वाला मटर का पौधा चुना गया है। वह लंबा होगा या छोटा और क्या उसकी संतान को उससे छोटा t मिल सकता है?',
    'Nursery mein Tt pea plant select hua. Woh tall dikhega ya short, aur kya offspring ko usse small t mil sakta hai?',
  ],
  'linear-equations': [
    'A notebook and a ₹4 eraser cost ₹11 together. What is the notebook price, and how do you isolate it in x + 4 = 11?',
    'एक कॉपी और 4 रुपये की रबड़ की कुल कीमत 11 रुपये है। x + 4 = 11 से कॉपी का दाम और दोनों पक्षों पर की गई क्रिया बताइए।',
    'Notebook aur ₹4 ka eraser milkar ₹11 ke hain. x + 4 = 11 se notebook ka price aur dono sides par operation batao.',
  ],
  'quadratic-equations': [
    'A number makes (x − 7)(x − 9) zero. Find both possibilities for x.',
    '(x − 7)(x − 9) का गुणनफल शून्य है। x के दोनों मान बताइए।',
    '(x − 7)(x − 9) ka product zero hai. x ki dono possible values batao.',
  ],
  'pythagorean-theorem': [
    'A rectangular garden is 8 metres wide and 15 metres long. How long is a straight path between opposite corners, and what do you add to find it?',
    'बगीचा 8 मीटर चौड़ा और 15 मीटर लंबा है। विपरीत कोनों की सीधी दूरी कितनी है और उसे निकालने के लिए क्या जोड़ेंगे?',
    'Garden 8 metres wide aur 15 metres long hai. Opposite corners ki seedhi distance kitni hai aur use nikaalne ke liye kya add karoge?',
  ],
};

const languageIndex = { en: 0, hi: 1, hinglish: 2 };

export function transferQuestion(topic, language) {
  return prompts[topic.id][languageIndex[language]];
}
