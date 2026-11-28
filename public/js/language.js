import { normalizeText } from './intent.js';

const phonetic = new Map(Object.entries({
  'बोथ': 'both', 'फोर्स': 'force', 'फोर्सज': 'forces', 'फोर्सेज': 'forces', 'फोर्सेस': 'forces',
  'अरे': 'are', 'आर': 'are', 'इक्वल': 'equal', 'ईक्वल': 'equal', 'इक्वल्ली': 'equally',
  'एंड': 'and', 'देयर': 'their', 'दिशाज': 'directions', 'डायरेक्शंस': 'directions',
  'डायरेक्शन्स': 'directions', 'डायरेक्शन': 'direction', 'अपोजिट': 'opposite',
  'ऑपोजिट': 'opposite', 'ओपोजिट': 'opposite', 'सेम': 'same', 'नॉट': 'not', 'नौट': 'not',
  'एक्सप्लेन': 'explain', 'अगेन': 'again', 'रिपीट': 'repeat', 'हिंट': 'hint',
  'फोटोसिंथेसिस': 'photosynthesis', 'फोटोसिन्थेसिस': 'photosynthesis',
  'वोल्टेज': 'voltage', 'करंट': 'current', 'रेजिस्टेंस': 'resistance', 'रेसिस्टेंस': 'resistance',
  'ऑक्सीजन': 'oxygen', 'ग्लूकोज': 'glucose', 'ग्लूकोज़': 'glucose', 'कार्बन': 'carbon',
  'डाइऑक्साइड': 'dioxide', 'एनर्जी': 'energy', 'स्क्वेयर': 'square', 'मास': 'mass',
  'मोशन': 'motion', 'एक्सीलरेशन': 'acceleration', 'पॉज': 'pause', 'पॉज़': 'pause',
  'रिज्यूम': 'resume', 'स्टॉप': 'stop', 'इंग्लिश': 'english', 'हिंग्लिश': 'hinglish',
  'नो': 'no', 'ज़ीरो': 'zero', 'जीरो': 'zero', 'ज़ीरो': 'zero', 'नेट': 'net',
  'स्पीड': 'speed', 'कॉन्स्टेंट': 'constant', 'कॉनस्टेंट': 'constant', 'वेलोसिटी': 'velocity',
  'अनबैलेंस्ड': 'unbalanced', 'अनबैलेंस': 'unbalanced', 'एक्सेलरेशन': 'acceleration',
  'डबल': 'double', 'हाफ': 'half', 'प्रोटॉन्स': 'protons', 'इलेक्ट्रॉन्स': 'electrons',
  'एसिडिक': 'acidic', 'बेसिक': 'basic', 'न्यूट्रल': 'neutral', 'ग्लुकोज़': 'glucose',
  'पुश': 'push', 'मैग्निट्यूड': 'magnitude', 'अपॉजिट': 'opposite', 'फॉल': 'fall',
  'डाउन': 'down', 'आइडेंटिकल': 'identical', 'कांस्टन्ट': 'constant', 'वेलौसिटी': 'velocity',
  'रेजिस्टन्स': 'resistance', 'फिक्स': 'fixed', 'पीएच': 'ph', 'सेवेन': 'seven',
  'बबल': 'bubble', 'सब्स्टेन्स': 'substance',
  'एट': 'eight', 'इलेक्ट्रान्स': 'electrons', 'प्रोटान': 'proton', 'काउंट': 'count',
  'डिटरमिन्स': 'determines', 'एलिमेंट': 'element', 'डायॉक्साइड': 'dioxide', 'गलूकोस': 'glucose',
  'आक्सीजन': 'oxygen', 'ग्लूकोस': 'glucose', 'मेंब्रेन': 'membrane', 'फिल्टर': 'filter',
  'टॉल': 'tall', 'ऑफस्प्रिंग': 'offspring', 'फाइव': 'five', 'टू': 'two', 'थ्री': 'three',
  'एक्स': 'x', 'इक्वल्स': 'equals', 'टु': 'to', 'डी': 'd', 'एन': 'n', 'ए': 'a', 'पी': 'p',
}).map(([word, meaning]) => [normalizeText(word), meaning]));

const hindiCues = new Set('aap aur batao bolo hai hain haan hum ka ke ki karo kya lagta mujhe nahi par samjhao samjha samjhaiye se teesra teen wala'.split(' '));
const englishCues = new Set('a about again and are both can do equal explain for from has how in is its law me not of on opposite please repeat same that the their there they to want what when why with you'.split(' '));

export function normalizeSpeech(input) {
  return normalizeText(input).split(' ').map((word) => phonetic.get(word) || word).join(' ');
}

export function detectInputLanguage(input) {
  let hindi = 0;
  let english = 0;
  let romanHindi = false;
  for (const word of normalizeText(input).split(' ')) {
    if (hindiCues.has(word)) {
      hindi++;
      romanHindi = true;
    } else if (phonetic.has(word) || englishCues.has(word)) {
      english++;
    } else if (/\p{Script=Devanagari}/u.test(word)) {
      hindi++;
    } else if (/^[a-z]{3,}$/u.test(word)) {
      english++;
    }
  }
  if (hindi && english || romanHindi) return 'hinglish';
  if (hindi) return 'hi';
  return english ? 'en' : null;
}

export function responseLanguage(preference, detected, previous = 'hi') {
  return preference === 'auto' ? detected || previous : preference;
}

export function recognitionLanguage(setting, preference, lastInput) {
  if (setting !== 'auto') return setting;
  return (preference === 'auto' ? lastInput : preference) === 'en' ? 'en-IN' : 'hi-IN';
}
