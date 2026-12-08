// Partje: the little orange slice that keeps you company, and what it says.

const FACE = '#1A120B';

const MOODS = {
  // standing, waving with one arm
  hoi: {
    legs: ['M51 84L47 104L40 105', 'M69 84L73 104L80 105'],
    armL: 'M32 60Q23 67 21 78',
    armR: 'M88 56Q99 49 102 36',
    eyes: `<circle cx="51" cy="52" r="3.3"/><circle cx="69" cy="52" r="3.3"/>`,
    mouth: `<path d="M51 62Q60 70 69 62" fill="none"/>`,
    extra: '',
  },
  // jumping jack: it is time
  nu: {
    legs: ['M50 84L39 103L32 103', 'M70 84L81 103L88 103'],
    armL: 'M33 51Q22 42 18 29',
    armR: 'M87 51Q98 42 102 29',
    eyes: `<circle cx="51" cy="51" r="3.6"/><circle cx="69" cy="51" r="3.6"/>`,
    mouth: `<ellipse cx="60" cy="65" rx="5.5" ry="4.8" fill="${FACE}"/>`,
    extra: `<g class="pj-marks"><path d="M10 44L3 41M12 54L4 55M110 44L117 41M108 54L116 55"/></g>`,
  },
  // sitting, asleep
  slaap: {
    legs: ['M50 84L40 95L28 95', 'M70 84L80 95L92 95'],
    armL: 'M32 60Q25 70 30 80',
    armR: 'M88 60Q95 70 90 80',
    eyes: `<path d="M48 53Q52 57 56 53M64 53Q68 57 72 53" fill="none"/>`,
    mouth: `<circle cx="60" cy="64" r="2.4" fill="none"/>`,
    extra: `<g class="pj-z"><text x="92" y="30" font-size="18">z</text><text x="104" y="17" font-size="13">z</text></g>`,
  },
  // arms up, done
  top: {
    legs: ['M51 84L44 99L37 97', 'M69 84L76 99L83 97'],
    armL: 'M34 50Q26 38 27 24',
    armR: 'M86 50Q94 38 93 24',
    eyes: `<path d="M48 55Q52 49 56 55M64 55Q68 49 72 55" fill="none"/>`,
    mouth: `<path d="M51 61Q60 74 69 61Z" fill="${FACE}"/>`,
    extra: `<g class="pj-spark"><path d="M14 14v10M9 19h10M106 8v8M102 12h8M110 62v6M107 65h6"/></g>`,
  },
};

/** Inline SVG of Partje in one of its moods: hoi | nu | slaap | top. */
export function partje(mood = 'hoi', size = 84) {
  const m = MOODS[mood] || MOODS.hoi;
  return `<svg class="partje pj-${mood}" viewBox="0 0 120 112" width="${size}" height="${Math.round(size * 112 / 120)}" aria-hidden="true">
    <g class="pj-all">
      <g class="pj-limb"><path class="pj-leg" d="${m.legs[0]}"/><path class="pj-leg" d="${m.legs[1]}"/>
        <path class="pj-arm-l" d="${m.armL}"/><path class="pj-arm-r" d="${m.armR}"/>${m.extra}</g>
      <circle class="pj-peel" cx="60" cy="56" r="30"/>
      <circle class="pj-flesh" cx="60" cy="56" r="22.5"/>
      <path class="pj-seg" d="M60 37v38M43.5 46.5l33 19M43.5 65.5l33-19"/>
      <g class="pj-face" fill="${FACE}" stroke="${FACE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <g stroke="none">${m.eyes.includes('<path') ? '' : m.eyes}</g>${m.eyes.includes('<path') ? m.eyes : ''}${m.mouth}
      </g>
    </g>
  </svg>`;
}

const DUE = [
  'Hé. Opstaan, jij.',
  'Je stoel redt zich wel even.',
  'Eén minuutje. Meer vraag ik niet.',
  'Kom, we gaan even los.',
];
const FIRST = [
  'Straks de eerste van vandaag.',
  'Vandaag gaan we vaak even staan.',
];
const WAIT = [
  'Die is binnen. Ga maar weer zitten.',
  'Lekker bezig. Tot zo.',
  'Zo. Dat voelt beter, toch?',
  'Zin in een extraatje? Mag altijd.',
];
const GOAL = [
  'Dagdoel gehaald. Ik ben trots op je.',
  'Kijk jou nou. Doel binnen.',
];
const REST_DONE = [
  'Klaar voor vandaag. Ik lig even.',
  'Morgen weer. Tot dan.',
];
const REST_DAY = [
  'Rustdag. Een wandeling mag altijd.',
  'Vrij vandaag. Een extraatje mag.',
];

const pick = (list, seed) => list[seed % list.length];

/** What Partje says on the home screen, and in which mood. */
export function say(up, now, doneToday, goal, hadSlotsToday) {
  const h = now.getHours();
  const seed = now.getDate() + h;
  if (up.state === 'due') return { mood: 'nu', text: pick(DUE, seed) };
  if (doneToday >= goal) return { mood: 'top', text: pick(GOAL, seed) };
  if (up.state === 'wait') {
    if (doneToday === 0) {
      const greet = h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond';
      return { mood: 'hoi', text: `${greet}. ${pick(FIRST, seed)}` };
    }
    return { mood: 'hoi', text: pick(WAIT, seed) };
  }
  if (up.state === 'rest') return { mood: 'slaap', text: pick(hadSlotsToday ? REST_DONE : REST_DAY, seed) };
  return { mood: 'slaap', text: 'Nog geen ritme. Kies je dagen bij Ritme.' };
}

export const DONE_WORDS = ['Lekker.', 'Zo!', 'Netjes.', 'Hup!', 'Kijk nou.'];

/** A short cheer for the running timer, by how far along it is. */
export function cheer(fraction, secondsLeft, perSide) {
  if (secondsLeft <= 3) return 'Bijna!';
  if (secondsLeft <= 10) return 'Nog even volhouden…';
  if (fraction >= 0.5) return perSide ? 'Andere kant, zelfde werk.' : 'Halverwege!';
  if (fraction >= 0.2) return 'Adem door. Gaat goed.';
  return 'Daar gaan we.';
}
