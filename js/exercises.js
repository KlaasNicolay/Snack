// The snack library.
// src 'hg'    = an example Huberman names when he describes Galpin's exercise snacks
// src 'var'   = a variation in the same category (same idea, different movement)
// src 'extra' = mobility; not part of the Huberman/Galpin snacks, added by this app

export const CATEGORIES = {
  hart: {
    id: 'hart',
    name: 'Hart',
    long: 'Cardio-snack',
    blurb: 'Heel kort, hartslag omhoog.',
  },
  kracht: {
    id: 'kracht',
    name: 'Kracht',
    long: 'Spieruithouding',
    blurb: 'Eén tot twee minuten volhouden.',
  },
  soepel: {
    id: 'soepel',
    name: 'Soepel',
    long: 'Losmaken',
    blurb: 'Uit je stoelhouding komen.',
  },
};

export const CAT_ORDER = ['hart', 'kracht', 'soepel'];

export const EXERCISES = [
  // ── Hart ────────────────────────────────────────────────────────────────
  {
    id: 'jumping-jacks', cat: 'hart', src: 'hg', name: 'Jumping jacks',
    mode: 'reps', reps: 100,
    cue: 'Sta op van je bureau en tel tot honderd.',
    steps: ['Spring je voeten wijd terwijl je armen boven je hoofd komen.', 'Spring terug. Houd een vlot, gelijkmatig tempo.', 'Land zacht, knieën licht gebogen.'],
    tip: 'Te veel? Doe er 25 of 50. Het telt ook.',
  },
  {
    id: 'trapsprint', cat: 'hart', src: 'hg', name: 'Trapsprint',
    mode: 'timer', secs: 30,
    cue: 'Zo snel omhoog als veilig kan.',
    steps: ['Zoek een trap en ga vlot omhoog, tree voor tree.', 'Loop rustig terug naar beneden.', 'Herhaal tot de tijd om is.'],
    tip: 'Geen warming-up, dus: niet struikelen is belangrijker dan snel zijn.',
  },
  {
    id: 'hoge-knieen', cat: 'hart', src: 'var', name: 'Hoge knieën',
    mode: 'timer', secs: 30,
    cue: 'Rennen op de plaats, knieën tot heuphoogte.',
    steps: ['Ren op de plaats en trek je knieën hoog op.', 'Armen zwaaien mee, borst blijft open.', 'Blijf op je voorvoeten.'],
    tip: 'Rustiger: marcheer met hoge knieën in plaats van rennen.',
  },
  {
    id: 'schaduwboksen', cat: 'hart', src: 'var', name: 'Schaduwboksen',
    mode: 'timer', secs: 45,
    cue: 'Licht op je voeten, handen bij je kin.',
    steps: ['Stoot afwisselend links en rechts naar voren.', 'Blijf bewegen op je voeten, draai je heupen mee.', 'Strek je ellebogen net niet helemaal.'],
    tip: 'Voeg af en toe een buk of een stap opzij toe.',
  },
  {
    id: 'touwtje', cat: 'hart', src: 'var', name: 'Touwtje zonder touw',
    mode: 'timer', secs: 45,
    cue: 'Kleine sprongetjes, polsen draaien.',
    steps: ['Spring laag en vlot op je voorvoeten.', 'Draai je polsen alsof je een touw vasthoudt.', 'Schouders laag, adem door.'],
    tip: 'Wissel af: twee voeten, links, rechts.',
  },
  {
    id: 'schaatssprongen', cat: 'hart', src: 'var', name: 'Schaatssprongen',
    mode: 'timer', secs: 30,
    cue: 'Van links naar rechts, als een schaatser.',
    steps: ['Spring zijwaarts van je ene op je andere been.', 'Laat je achterste been achter je standbeen langs zwaaien.', 'Land gecontroleerd en zet meteen weer af.'],
    tip: 'Rustiger: stap in plaats van springen.',
  },
  {
    id: 'mountain-climbers', cat: 'hart', src: 'var', name: 'Mountain climbers',
    mode: 'timer', secs: 30,
    cue: 'Plankhouding, knieën om en om naar je borst.',
    steps: ['Handen onder je schouders, lichaam in één lijn.', 'Trek om en om een knie naar je borst.', 'Houd je heupen laag en je tempo strak.'],
    tip: 'Rustiger: handen op je bureau of een stoel.',
  },

  // ── Kracht ──────────────────────────────────────────────────────────────
  {
    id: 'wall-sit', cat: 'kracht', src: 'hg', name: 'Wall sit',
    mode: 'timer', secs: 45,
    cue: 'Rug tegen de muur, zitten zonder stoel.',
    steps: ['Zak langs de muur tot je bovenbenen horizontaal zijn.', 'Knieën boven je enkels, rug plat tegen de muur.', 'Adem rustig door en blijf zitten.'],
    tip: 'Te zwaar? Zak minder diep.',
  },
  {
    id: 'plank', cat: 'kracht', src: 'hg', name: 'Plank',
    mode: 'timer', secs: 45,
    cue: 'Eén rechte lijn van hoofd tot hiel.',
    steps: ['Steun op je onderarmen en tenen.', 'Span je buik en billen aan, heupen niet laten zakken.', 'Kijk naar de grond, nek lang.'],
    tip: 'Rustiger: knieën op de grond.',
  },
  {
    id: 'push-ups', cat: 'kracht', src: 'hg', name: 'Push-ups',
    mode: 'reps', reps: null,
    cue: 'Zoveel als je er netjes uit krijgt.',
    steps: ['Handen iets breder dan je schouders.', 'Zak tot je borst vlak boven de grond is.', 'Duw in één lijn weer omhoog. Stop als je vorm breekt.'],
    tip: 'Rustiger: handen op je bureau of knieën op de grond.',
  },
  {
    id: 'sit-ups', cat: 'kracht', src: 'hg', name: 'Sit-ups',
    mode: 'reps', reps: null,
    cue: 'Rustig tempo, tot je vorm breekt.',
    steps: ['Ga op je rug liggen, knieën gebogen, voeten plat.', 'Rol omhoog tot je borst bij je knieën is.', 'Rol gecontroleerd terug. Niet aan je nek trekken.'],
    tip: 'Rustiger: crunches, alleen je schouderbladen van de grond.',
  },
  {
    id: 'air-squats', cat: 'kracht', src: 'var', name: 'Air squats',
    mode: 'reps', reps: 20,
    cue: 'Diep zakken, vlot omhoog.',
    steps: ['Voeten op schouderbreedte, tenen licht naar buiten.', 'Zak zo diep als comfortabel kan, hielen blijven staan.', 'Kom omhoog en strek je heupen volledig.'],
    tip: 'Houd je bureau vast als je balans zoekt.',
  },
  {
    id: 'lunges', cat: 'kracht', src: 'var', name: 'Lunges',
    mode: 'reps', reps: 10, perSide: true,
    cue: 'Grote stap, achterste knie richting vloer.',
    steps: ['Stap ver naar voren en zak recht omlaag.', 'Je voorste knie blijft boven je voet.', 'Duw jezelf terug en wissel van been.'],
    tip: 'Rustiger: stap naar achteren in plaats van naar voren.',
  },
  {
    id: 'kuitheffingen', cat: 'kracht', src: 'var', name: 'Kuitheffingen',
    mode: 'reps', reps: 25,
    cue: 'Op je tenen, langzaam weer omlaag.',
    steps: ['Sta rechtop, eventueel met een hand aan de muur.', 'Kom zo hoog mogelijk op je tenen.', 'Zak in twee tellen terug.'],
    tip: 'Pittiger: één been tegelijk.',
  },
  {
    id: 'glute-bridge', cat: 'kracht', src: 'var', name: 'Glute bridge',
    mode: 'timer', secs: 45,
    cue: 'Heupen omhoog en vasthouden.',
    steps: ['Ga op je rug liggen, voeten plat bij je billen.', 'Duw je heupen omhoog tot één lijn van knie tot schouder.', 'Knijp je billen aan en houd vast.'],
    tip: 'Pittiger: strek één been uit.',
  },
  {
    id: 'stoel-dips', cat: 'kracht', src: 'var', name: 'Stoel-dips',
    mode: 'reps', reps: 12,
    cue: 'Handen op de zitting, zakken en duwen.',
    steps: ['Zet je handen naast je heupen op een stevige stoel.', 'Schuif van de zitting en buig je ellebogen tot 90 graden.', 'Duw jezelf weer omhoog. Schouders weg van je oren.'],
    tip: 'Geen stoel op wieltjes. Rustiger: knieën gebogen.',
  },

  // ── Soepel ──────────────────────────────────────────────────────────────
  {
    id: 'diepe-squat', cat: 'soepel', src: 'extra', name: 'Diepe squat',
    mode: 'timer', secs: 60,
    cue: 'Zakken en daar gewoon even blijven.',
    steps: ['Zak in een diepe hurkzit, hielen aan de grond.', 'Duw je knieën met je ellebogen zacht naar buiten.', 'Wieg wat heen en weer, maak je rug lang.'],
    tip: 'Hielen komen los? Houd je vast aan een deurpost.',
  },
  {
    id: 'heup-90-90', cat: 'soepel', src: 'extra', name: '90/90 heupwissel',
    mode: 'timer', secs: 60,
    cue: 'Zittend, knieën van links naar rechts.',
    steps: ['Ga zitten met beide knieën 90 graden gebogen naar één kant.', 'Draai je knieën via het midden naar de andere kant.', 'Blijf rechtop en beweeg langzaam.'],
    tip: 'Steun met je handen achter je als dat nodig is.',
  },
  {
    id: 'schoudercirkels', cat: 'soepel', src: 'extra', name: 'Schoudercirkels',
    mode: 'timer', secs: 45,
    cue: 'De grootste cirkels die je kunt maken.',
    steps: ['Sta rechtop en strek één arm.', 'Draai hem langzaam in een zo groot mogelijke cirkel.', 'Wissel van richting en van arm.'],
    tip: 'Houd je romp stil: alleen je schouder beweegt.',
  },
  {
    id: 'kat-koe', cat: 'soepel', src: 'extra', name: 'Kat-koe',
    mode: 'timer', secs: 45,
    cue: 'Rug bol, rug hol, wervel voor wervel.',
    steps: ['Kom op handen en knieën.', 'Maak je rug rond en kijk naar je navel.', 'Laat je buik zakken en kijk schuin omhoog. Herhaal traag.'],
    tip: 'Kan ook staand, met je handen op je bureau.',
  },
  {
    id: 'voorover-hang', cat: 'soepel', src: 'extra', name: 'Voorover hangen',
    mode: 'timer', secs: 45,
    cue: 'Laat je bovenlijf zwaar naar beneden hangen.',
    steps: ['Sta met licht gebogen knieën en rol naar voren af.', 'Laat je hoofd en armen hangen, pak eventueel je ellebogen.', 'Adem diep uit en rol aan het eind rustig weer op.'],
    tip: 'Kom langzaam omhoog, zeker als je snel duizelig bent.',
  },
  {
    id: 'bankstretch', cat: 'soepel', src: 'extra', name: 'Heupbuiger-stretch',
    mode: 'timer', secs: 60, perSide: true,
    cue: 'Het tegengif voor uren zitten.',
    steps: ['Kniel op één knie, andere voet voor je.', 'Kantel je bekken en duw je heup rustig naar voren.', 'Halverwege klinkt een signaal: wissel van kant.'],
    tip: 'Leg iets zachts onder je knie.',
  },
  {
    id: 'open-boek', cat: 'soepel', src: 'extra', name: 'Open boek',
    mode: 'reps', reps: 8, perSide: true,
    cue: 'Draai je borstkas open.',
    steps: ['Ga op je zij liggen, knieën opgetrokken, armen gestrekt voor je.', 'Draai je bovenste arm in een boog naar de andere kant.', 'Volg je hand met je ogen en kom rustig terug.'],
    tip: 'Je knieën blijven op elkaar liggen.',
  },
  {
    id: 'nek', cat: 'soepel', src: 'extra', name: 'Halve nekcirkels',
    mode: 'timer', secs: 40,
    cue: 'Kin naar je borst, van schouder naar schouder.',
    steps: ['Laat je kin naar je borst zakken.', 'Rol je hoofd langzaam naar één schouder en terug door het midden.', 'Schouders blijven laag.'],
    tip: 'Niet achterover rollen; alleen de voorste helft.',
  },
  {
    id: 'uitvalstretch', cat: 'soepel', src: 'extra', name: 'Uitval met rotatie',
    mode: 'reps', reps: 5, perSide: true,
    cue: 'Eén grote stretch voor heup, rug en schouder.',
    steps: ['Stap in een diepe uitval, beide handen naast je voorste voet.', 'Draai je binnenste arm open naar het plafond.', 'Zet je hand terug en wissel van kant.'],
    tip: 'Achterste knie mag op de grond.',
  },
];

const LEVEL = { rustig: 0.7, normaal: 1, pittig: 1.3 };

const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

/** The exercise with its dose scaled to the chosen level. */
export function dosed(ex, level) {
  const f = LEVEL[level] ?? 1;
  const out = { ...ex };
  if (ex.mode === 'timer') {
    out.secs = ex.perSide ? round5((ex.secs * f) / 2) * 2 : round5(ex.secs * f);
  } else if (ex.reps != null) {
    const r = ex.reps * f;
    out.reps = ex.reps >= 20 ? round5(r) : Math.max(3, Math.round(r));
  }
  return out;
}

/** Short dose label: "45 s", "100×", "10× per kant", "max". */
export function doseLabel(ex) {
  if (ex.mode === 'timer') {
    return ex.perSide ? `${ex.secs / 2} s per kant` : `${ex.secs} s`;
  }
  if (ex.reps == null) return 'max';
  return ex.perSide ? `${ex.reps}× per kant` : `${ex.reps}×`;
}

export function byId(id) {
  return EXERCISES.find((e) => e.id === id) || null;
}

/**
 * Pick the next snack: the enabled category done least today, and within it the
 * exercise done longest ago. `skip` cycles past the first picks ("Andere").
 */
export function suggest(todayEntries, log, cats, skip = 0, forceCat = null) {
  const enabled = CAT_ORDER.filter((c) => cats[c]);
  const pool = enabled.length ? enabled : CAT_ORDER;
  let cat = forceCat;
  if (!cat || !CATEGORIES[cat]) {
    const counts = Object.fromEntries(pool.map((c) => [c, 0]));
    for (const e of todayEntries) if (e.cat in counts) counts[e.cat]++;
    cat = pool.reduce((best, c) => (counts[c] < counts[best] ? c : best), pool[0]);
  }
  const last = new Map();
  for (const e of log) last.set(e.id, Math.max(last.get(e.id) || 0, e.t));
  const list = EXERCISES.filter((e) => e.cat === cat)
    .map((e, i) => ({ e, i, t: last.get(e.id) || 0 }))
    .sort((a, b) => a.t - b.t || a.i - b.i);
  return list[((skip % list.length) + list.length) % list.length].e;
}
