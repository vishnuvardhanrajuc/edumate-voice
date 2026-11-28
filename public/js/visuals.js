import { visualCopy } from './visual-copy.js';
import { htmlLanguage } from './ui-copy.js';

const fill = '#e4edd4';
const dark = '#21483b';
const accent = '#587647';
const warm = '#e9d8ae';

const control = (key, label, min, max, value) => ({ key, label, min, max, value });

export const visualLessons = {
  'newtons-third-law': {
    title: 'One push. Two forces.',
    controls: [control('force', 'Force on each object (N)', 2, 12, 6)],
  },
  'newtons-second-law': {
    title: 'What changes acceleration?',
    controls: [control('force', 'Net force (N)', 2, 24, 12), control('mass', 'Mass (kg)', 1, 8, 4)],
  },
  'ohms-law': {
    title: 'Change the circuit',
    controls: [control('voltage', 'Voltage (V)', 0, 18, 6), control('resistance', 'Resistance (Ω)', 1, 12, 3)],
  },
  photosynthesis: {
    title: 'Follow the inputs and outputs',
    controls: [{ key: 'light', label: 'Light available', value: true }, { key: 'water', label: 'Water available', value: true }],
  },
  'pythagorean-theorem': {
    title: 'Measure the diagonal',
    controls: [control('a', 'First leg (m)', 2, 15, 3), control('b', 'Second leg (m)', 2, 15, 4)],
  },
  'acids-bases-ph': {
    title: 'Read the pH scale',
    controls: [control('ph', 'pH', 0, 14, 4)],
  },
};

const rounded = (number) => String(Number(number.toFixed(2)));

export function visualState(topicId, values = {}, stage = 'test') {
  const spec = Object.hasOwn(visualLessons, topicId) ? visualLessons[topicId] : null;
  if (!spec) return null;
  const settings = Object.fromEntries(spec.controls.map(({ key, min, max, value }) => {
    const supplied = values[key];
    return [key, typeof value === 'boolean' ? (typeof supplied === 'boolean' ? supplied : value)
      : Number.isFinite(supplied) ? Math.max(min, Math.min(max, supplied)) : value];
  }));
  const { force, mass, voltage, resistance, light, water, a, b, ph } = settings;
  if (topicId === 'newtons-third-law') {
    const wall = stage === 'adapt';
    const swimming = stage === 'transfer';
    return {
      ...settings, wall, swimming, forceOnLeft: -force, forceOnRight: force,
      detail: wall ? 'The wall pushes the hand to the left. The hand pushes the wall to the right.'
        : swimming ? 'The swimmer pushes water back. The water pushes the swimmer forward.'
          : 'The right skater pushes the left skater left. The left skater pushes the right skater right.',
      summary: force + ' N in each direction, acting on two different objects at the same time.',
    };
  }
  if (topicId === 'newtons-second-law') {
    return { ...settings, acceleration: force / mass, detail: 'For a cart of fixed mass, acceleration equals net force divided by mass.',
      summary: 'Acceleration = ' + rounded(force / mass) + ' m/s².' };
  }
  if (topicId === 'ohms-law') {
    return { ...settings, current: voltage / resistance, detail: 'Current equals voltage divided by resistance for this ohmic resistor at a fixed temperature.',
      summary: 'Current = ' + rounded(voltage / resistance) + ' A.' };
  }
  if (topicId === 'photosynthesis') {
    return { ...settings, active: light && water,
      detail: 'A green leaf uses light energy, water and carbon dioxide to make sugar and release oxygen. Carbon dioxide remains available in this model.',
      summary: light && water ? 'The leaf can make glucose and release oxygen.'
        : light ? 'Without water, this model cannot make glucose.' : 'Without light, photosynthesis stops in this model.' };
  }
  if (topicId === 'pythagorean-theorem') {
    return { ...settings, hypotenuse: Math.hypot(a, b), detail: 'In a right triangle, the square of the hypotenuse equals the sum of the squared legs.',
      summary: a * a + ' + ' + b * b + ' = ' + (a * a + b * b) + '. The hypotenuse is ' + rounded(Math.hypot(a, b)) + ' m.' };
  }
  const category = ph < 7 ? 'acidic' : ph > 7 ? 'basic' : 'neutral';
  return { ...settings, category, detail: 'For an aqueous solution at 25 °C, values below 7 are acidic and values above 7 are basic.',
    summary: 'pH ' + ph + ' is ' + category + '.' };
}

const label = (x, y, words, extra = '') => '<text x="' + x + '" y="' + y + '" text-anchor="middle" ' + extra + '>' + words + '</text>';
const box = (x, y, w, h, color, radius = 10) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + radius + '" fill="' + color + '"/>';
const line = (x1, y1, x2, y2, style = '') => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + style + '/>';
const arrow = (x1, y1, x2, y2) => line(x1, y1, x2, y2, 'class="diagram-arrow" marker-end="url(#lesson-arrow)"');

function forcePair(state, words) {
  const { force, wall, swimming } = state;
  const length = 22 + force * 4;
  const skater = '<g fill="' + dark + '"><circle cx="110" cy="80" r="7"/><path d="M102 91h16l5 27h-25z"/><path d="M102 113h5l-4 21h-6zm10 0h5l6 21h-6z"/></g>'
    + box(94, 134, 34, 4, accent, 2);
  const hand = '<path d="M90 102h22l8-9a5 5 0 0 1 8 5l-6 18H90z" fill="' + dark + '"/>';
  const swimmer = '<circle cx="98" cy="98" r="8" fill="' + dark + '"/><path d="M106 105h24l16 10m-30-10 10-15" class="diagram-stroke" fill="none"/>';
  const water = '<path d="M217 103q11-10 22 0t22 0t22 0m-66 12q11-10 22 0t22 0t22 0" class="diagram-stroke" fill="none"/>';
  const target = wall ? box(231, 76, 38, 60, dark, 4)
    + '<path d="M231 95h38m-38 19h38m-20-38v19m7 0v19m-7 0v22" stroke="' + warm + '" stroke-width="2"/>'
    : '<g transform="translate(360 0) scale(-1 1)">' + skater + '</g>';
  return box(52, 61, 116, 86, fill) + box(192, 61, 116, 86, fill)
    + (wall ? hand : swimming ? swimmer : skater) + (swimming ? water : target)
    + arrow(110, 46, 110 - length, 46) + arrow(250, 46, 250 + length, 46)
    + label(77, 28, force + ' N') + label(283, 28, force + ' N')
    + label(110, 170, wall ? words.hand || 'Hand' : swimming ? words.swimmer || 'Swimmer' : words.left || 'Left skater')
    + label(250, 170, wall ? words.wall || 'Wall' : swimming ? words.water || 'Water' : words.right || 'Right skater');
}

function acceleration(state, words) {
  const { force, mass, acceleration: quantity } = state;
  const length = 26 + 4 * force;
  return line(36, 141, 330, 141, 'stroke="#9bac8c" stroke-width="2" stroke-dasharray="4 5"')
    + box(68, 77, 104, 38, fill, 7) + box(78, 77 - 5 * mass, 84, 5 * mass, dark, 4)
    + label(120, 100, mass + ' kg') + '<circle cx="87" cy="122" r="10" fill="' + dark + '"/><circle cx="152" cy="122" r="10" fill="' + dark + '"/>'
    + arrow(184, 95, 184 + length, 95) + label(240, 76, force + ' N ' + (words.net || 'net'))
    + label(180, 166, rounded(quantity) + ' m/s²', 'class="diagram-value"');
}

function circuit(state) {
  const { voltage, resistance, current } = state;
  return '<path d="M74 103v-52h212v29m0 53v13H74v-23" class="diagram-stroke"/>'
    + line(53, 103, 95, 103, 'class="diagram-stroke"') + line(63, 122, 85, 122, 'class="diagram-stroke"')
    + box(268, 80, 36, 53, fill, 6)
    + '<path d="M286 80v5l-7 6 14 6-14 6 14 6-14 6 7 6v12" class="diagram-stroke"/>'
    + label(110, 119, voltage + ' V') + label(324, 112, resistance + ' Ω')
    + (current > 0 ? arrow(112, 51, 220, 51) : '')
    + label(175, 34, rounded(current) + ' A', 'class="diagram-value"');
}

function sunlight(state, words) {
  const muted = 'opacity=".36"';
  const light = state.light ? '' : muted;
  const water = state.water ? '' : muted;
  const products = state.active ? '' : muted;
  return '<g ' + light + '><circle cx="178" cy="36" r="12" fill="' + warm + '"/>'
    + label(178, 17, words.light || 'Light energy') + arrow(178, 51, 178, 65) + '</g>'
    + '<path d="M144 103c14-39 50-39 73-28-8 33-26 53-73 28z" fill="' + accent + '"/>'
    + '<path d="M147 105c26-5 43-12 56-23" stroke="#f4efdb" stroke-width="2" fill="none"/>'
    + label(80, 80, words.carbon || 'Carbon dioxide') + arrow(44, 99, 133, 99)
    + '<g ' + water + '>' + label(178, 169, words.water || 'Water') + arrow(178, 150, 178, 126) + '</g>'
    + '<g ' + products + '>' + arrow(219, 100, 282, 100) + label(290, 79, words.glucose || 'Glucose')
    + label(290, 126, words.oxygen || 'Oxygen released') + '</g>';
}

function triangle(state) {
  const { a, b, hypotenuse } = state;
  const scale = Math.min(212 / a, 106 / b);
  const width = a * scale;
  const height = b * scale;
  const left = (360 - width) / 2;
  const right = left + width;
  const bottom = 140;
  const top = bottom - height;
  return '<path d="M' + left + ' ' + top + 'v' + height + 'h' + width + 'z" fill="' + fill + '" class="diagram-stroke"/>'
    + '<path d="M' + left + ' ' + (bottom - 12) + 'h12v12" fill="none" stroke="' + accent + '" stroke-width="2"/>'
    + label((left + right) / 2, 163, a + ' m') + label(left - 23, (top + bottom) / 2, b + ' m')
    + label((left + right) / 2 + 16, (top + bottom) / 2 - 13, rounded(hypotenuse) + ' m', 'class="diagram-value"');
}

function scale(state, words) {
  const colors = ['#dcab93', '#eecab0', '#efd9b4', '#eeddb9', '#e8dfb7', '#e6e3bb', '#f0e5c9', '#dceacb',
    '#cddfbf', '#c1d9ba', '#b7d2b9', '#b2cbbd', '#a6c6b8', '#99beb0', '#89b9aa'];
  const marks = colors.map((color, index) => box(30 + index * 20, 78, 20, 27, color, 0)).join('');
  const pointer = 40 + state.ph * 20;
  return marks + '<path d="M' + (pointer - 6) + ' 67h12l-6 8z" fill="' + dark + '"/>'
    + label(pointer, 54, 'pH ' + state.ph, 'class="diagram-value"')
    + label(40, 126, '0') + label(180, 126, '7') + label(320, 126, '14')
    + label(83, 150, words.acidic || 'Acidic') + label(180, 150, words.neutral || 'Neutral') + label(276, 150, words.basic || 'Basic');
}

const illustrations = {
  'newtons-third-law': forcePair, 'newtons-second-law': acceleration, 'ohms-law': circuit,
  photosynthesis: sunlight, 'pythagorean-theorem': triangle, 'acids-bases-ph': scale,
};
const exampleValues = {
  'pythagorean-theorem': { test: { a: 3, b: 4 }, adapt: { a: 5, b: 12 }, transfer: { a: 8, b: 15 } },
  'acids-bases-ph': { test: { ph: 4 }, adapt: { ph: 3 }, transfer: { ph: 5 } },
};

export function createVisualPanel(panel, document) {
  const drawing = document.querySelector('#visual-drawing');
  const controls = document.querySelector('#visual-controls');
  const title = document.querySelector('#visual-title');
  const detail = document.querySelector('#visual-detail');
  const summary = document.querySelector('#visual-summary');
  let activeTopic;
  let values = {};
  let stage;
  let locale;

  function render() {
    const state = visualState(activeTopic, values, stage);
    const words = visualCopy(locale);
    const localized = words[activeTopic];
    // Only authored SVG and bounded numeric inputs are rendered here.
    drawing.innerHTML = '<svg viewBox="0 0 360 182" aria-hidden="true" focusable="false"><defs>'
      + '<marker id="lesson-arrow" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="7" refY="4" orient="auto">'
      + '<path d="M0 0l8 4-8 4z" fill="' + dark + '"/></marker></defs>'
      + illustrations[activeTopic](state, words) + '</svg>';
    const detailText = localized ? localized.detail(state) : state.detail;
    const summaryText = localized ? localized.summary(state, rounded) : state.summary;
    if (detail.textContent !== detailText) detail.textContent = detailText;
    if (summary.textContent !== summaryText) summary.textContent = summaryText;
  }

  return (topicId, nextStage, language = 'en') => {
    const spec = visualLessons[topicId];
    panel.hidden = !spec;
    if (!spec) return;
    const contextChanged = (activeTopic !== topicId || stage !== nextStage) && exampleValues[topicId];
    const updated = activeTopic !== topicId || locale !== language || contextChanged;
    if (!updated && stage === nextStage) return;
    stage = nextStage;
    if (updated) {
      if (activeTopic !== topicId || contextChanged) values = exampleValues[topicId]?.[nextStage] || {};
      activeTopic = topicId;
      locale = language;
      panel.lang = htmlLanguage(locale);
      const translated = visualCopy(locale)[activeTopic];
      title.textContent = translated?.title || spec.title;
      controls.replaceChildren();
      for (const [index, { key, label: text, min, max, value }] of spec.controls.entries()) {
        const name = document.createElement('label');
        const description = document.createElement('span');
        const input = document.createElement('input');
        const number = typeof value === 'number';
        description.textContent = translated?.controls[index] || text;
        input.type = number ? 'range' : 'checkbox';
        const output = document.createElement('span');
        output.className = 'visual-value';
        output.setAttribute('aria-hidden', 'true');
        if (number) {
          input.min = min;
          input.max = max;
          input.value = values[key] ?? value;
          output.textContent = input.value;
        } else input.checked = values[key] ?? value;
        input.addEventListener('input', () => {
          values[key] = number ? Number(input.value) : input.checked;
          if (number) output.textContent = input.value;
          render();
        });
        name.append(description, input, output);
        controls.append(name);
      }
    }
    render();
  };
}
