import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { getTopic, topics } from '../public/js/topics.js';

const samples = {
  'newtons-first-law': ['It stops by itself', 'It keeps moving at constant velocity until a net force acts.',
    'समान वेग से चलता रहेगा, असंतुलित बल से गति बदलेगी।', 'Same speed, jab tak unbalanced force na lage.'],
  'newtons-second-law': ['It has more acceleration', 'Less acceleration because force divided by mass.',
    'कम त्वरण होगा। बल को द्रव्यमान से भाग दें।', 'Less acceleration, force divided by mass.'],
  'newtons-third-law': ['The heavier skater pushes harder', 'Both forces are equal and opposite.',
    'दोनों बल बराबर और विपरीत हैं।', 'Dono force barabar aur opposite hain.'],
  gravitation: ['The heavy stone falls faster', 'They accelerate downward with the same acceleration.',
    'नीचे की ओर दोनों का त्वरण बराबर है।', 'Neeche, dono ka same acceleration.'],
  'ohms-law': ['The current stays same', 'The current doubles and the resistance stays constant.',
    'धारा दोगुनी और प्रतिरोध स्थिर रहेगा।', 'Current double hoga, resistance same hai.'],
  'acids-bases-ph': ['It is basic', 'Acidic, because its pH is below 7.',
    'अम्लीय, पीएच ७ से कम है।', 'Acidic hai, 7 se neeche.'],
  'chemical-reactions': ['It is only a physical change', 'Gas bubbles form, which show a new substance.',
    'गैस के बुलबुले आते हैं और नया पदार्थ बनता है।', 'Gas bubbles, naya substance banta hai.'],
  'atomic-structure': ['The neutron count decides; neutrons identify the element', 'Eight electrons; the number of protons identifies it.',
    'आठ इलेक्ट्रॉन, प्रोटॉन की संख्या बताएगी।', 'Eight electrons aur proton count.'],
  photosynthesis: ['The roots get food from the soil', 'It uses carbon dioxide and water to make sugar.',
    'कार्बन डाइऑक्साइड और पानी से शर्करा बनती है।', 'Carbon dioxide aur paani se glucose banta hai.'],
  'human-respiration': ['It is only breathing', 'Oxygen and glucose to release energy.',
    'ऑक्सीजन और ग्लूकोज़ से ऊर्जा।', 'Oxygen aur glucose se energy.'],
  'cell-structure': ['The membrane lets everything in', 'DNA and a membrane that controls entry.',
    'डीएनए और झिल्ली चुनिंदा पदार्थों को आने देती है।', 'Nucleus DNA rakhta hai, membrane selective hai.'],
  heredity: ['The recessive allele disappears', 'Tall, and it can pass the recessive allele.',
    'पौधा लंबा है और अप्रभावी एलील संतान को दे सकता है।', 'Tall hai aur recessive allele pass kar sakta hai.'],
  'linear-equations': ['Only one side changes', '6; subtract 2 from both sides.',
    '६, दोनों तरफ से दो घटाएँ।', 'Six, dono sides se 2 subtract karo.'],
  'quadratic-equations': ['There is only one root', '4 and 5.',
    'चार और पाँच।', 'Chaar aur paanch.'],
  'pythagorean-theorem': ['Add the lengths directly', '13 metres, add the squares.',
    'तेरह मीटर, भुजाओं के वर्ग जोड़ें।', '13 metres, squares ko add karo.'],
};

test('the catalog has 15 distinct profiles and complete multilingual teaching copy', () => {
  assert.equal(topics.length, 15);
  assert.equal(new Set(topics.map(({ id }) => id)).size, topics.length);
  for (const topic of topics) {
    assert.ok(topic.grade === 9 || topic.grade === 10);
    assert.ok(topic.subject);
    assert.ok(topic.aliases.length >= 4);
    for (const language of ['hi', 'en', 'hinglish']) {
      const copy = topic.languages[language];
      for (const field of ['title', 'objective', 'introduction', 'simpler', 'alternative', 'question', 'reassess', 'hint', 'complete']) {
        assert.ok(copy[field], `${topic.id} ${language} ${field}`);
      }
      assert.ok(copy.revision || topic.revision[language]);
    }
  }
});

for (const topic of topics) {
  test(`${topic.id} teaches, diagnoses, adapts and reassesses in all three languages`, () => {
    const [wrong, en, hi, hinglish] = samples[topic.id];
    for (const [language, answer] of Object.entries({ en, hi, hinglish })) {
      const copy = topic.languages[language];
      const taught = beginLesson(topic, language);
      assert.deepEqual(taught.paragraphs, [copy.introduction, copy.question]);
      const hint = advanceLesson(taught.session, 'hint', language);
      assert.equal(hint.assessment.classification, 'clarification-request');
      assert.deepEqual(hint.session, { ...taught.session, assistance: ['hint'] });
      assert.ok(hint.paragraphs.includes(copy.hint));
      const adapted = advanceLesson(taught.session, wrong, language);
      assert.equal(adapted.assessment.status, 'incorrect', `${language}: ${wrong}`);
      assert.ok(adapted.assessment.misconception);
      assert.ok(adapted.paragraphs.includes(copy[adapted.assessment.misconception]));
      assert.ok(adapted.paragraphs.includes(copy.alternative));
      assert.equal(adapted.paragraphs.at(-1), copy.reassess);
      const passed = advanceLesson(adapted.session, answer, language);
      assert.equal(passed.session.step, 'complete', `${language}: ${answer}`);
      assert.equal(passed.completed, topic.id);
      assert.equal(passed.assessment.stage, 'reassessment');
    }
  });
}

test('rejects swapped scientific roles, negated answers and signed distractors', () => {
  const photosynthesis = beginLesson(getTopic('photosynthesis'), 'en').session;
  assert.equal(advanceLesson(photosynthesis, 'It uses water and sugar as food and releases carbon dioxide.', 'en').assessment.status, 'incorrect');
  assert.equal(advanceLesson(photosynthesis, 'Carbon dioxide, not water, to make sugar.', 'en').assessment.status, 'incorrect');
  const quadratic = beginLesson(getTopic('quadratic-equations'), 'en').session;
  assert.equal(advanceLesson(quadratic, '2 and 3', 'en').session.step, 'complete');
  assert.notEqual(advanceLesson(quadratic, '-2 and -3', 'en').session.step, 'complete');
  assert.notEqual(advanceLesson(quadratic, '2.3', 'en').session.step, 'complete');
  assert.equal(advanceLesson(quadratic, '2, 3 and 4', 'en').assessment.status, 'incorrect');
  const linear = beginLesson(getTopic('linear-equations'), 'en').session;
  assert.equal(advanceLesson(linear, '5, add 3 to both sides.', 'en').assessment.status, 'incorrect');
});
