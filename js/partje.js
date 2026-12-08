// Partje: a bold little athlete with an orange slice for a head, and its voice.

// Each pose: head centre, torso outline, then arms and legs as polylines
// (shoulder → elbow → hand, hip → knee → foot).
const POSES = {
  // standing, hands on hips
  hoi: {
    head: [60, 17],
    torso: 'M42 37L78 37L68 70L52 70Z',
    limbs: ['43,39 24,55 49,66', '77,39 96,55 71,66', '54,70 50,92 46,112', '66,70 70,92 74,112'],
    extra: '',
  },
  // jumping jack: it is time
  nu: {
    head: [60, 19],
    torso: 'M42 39L78 39L68 72L52 72Z',
    limbs: ['43,41 25,32 13,13', '77,41 95,32 107,13', '54,72 41,92 29,110', '66,72 79,92 91,110'],
    extra: '<path class="pj-marks" d="M10 46l-8-3M11 58l-9 2M110 46l8-3M109 58l9 2"/>',
  },
  // on its back, knee up, hands behind the head
  slaap: {
    head: [20, 90],
    torso: 'M36 82L72 88L72 102L36 100Z',
    limbs: ['40,86 22,72 8,80', '72,95 92,70 106,102', '72,97 98,88 114,104'],
    extra: '<g class="pj-z"><text x="34" y="58" font-size="20">z</text><text x="50" y="42" font-size="15">z</text></g>',
  },
  // double biceps: done
  top: {
    head: [60, 17],
    torso: 'M42 37L78 37L68 70L52 70Z',
    limbs: ['43,40 21,35 31,13', '77,40 99,35 89,13', '54,70 46,92 39,112', '66,70 74,92 81,112'],
    extra: '<path class="pj-marks pj-spark" d="M8 44v10M3 49h10M112 44v10M107 49h10M104 74v6M101 77h6"/>',
  },
};

/** Inline SVG of Partje in one of its poses: hoi | nu | slaap | top. */
export function partje(mood = 'hoi', size = 84) {
  const m = POSES[mood] || POSES.hoi;
  const [hx, hy] = m.head;
  const r = 13.5;
  const seg = `M${hx} ${hy - 9.5}v19M${hx - 8.2} ${hy - 4.7}l16.4 9.4M${hx - 8.2} ${hy + 4.7}l16.4-9.4`;
  return `<svg class="partje pj-${mood}" viewBox="0 0 120 118" width="${size}" height="${Math.round(size * 118 / 120)}" aria-hidden="true">
    <g class="pj-all">
      ${m.extra}
      <g class="pj-limb">${m.limbs.map((pts) => `<polyline points="${pts}"/>`).join('')}</g>
      <path class="pj-torso" d="${m.torso}"/>
      <circle class="pj-head" cx="${hx}" cy="${hy}" r="${r}"/>
      <path class="pj-head-seg" d="${seg}"/>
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
