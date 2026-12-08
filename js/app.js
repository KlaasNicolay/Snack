import {
  DEFAULT_SETTINGS, slotStates, nextUp, entriesOn, streak, weekStart, addDays,
  dayKey, formatCountdown, formatTime,
} from './schedule.js';
import { CATEGORIES, CAT_ORDER, EXERCISES, dosed, doseLabel, byId, suggest } from './exercises.js';
import { buildICS } from './ics.js';
import { partje, say, cheer, DONE_WORDS } from './partje.js';

// Inside an embedded preview there is no service worker, no notifications and
// no downloads; the app then says so instead of offering dead buttons.
const FRAMED = (() => { try { return window.self !== window.top; } catch { return true; } })();
const KEY = 'snack.v1';
const TABS = ['vandaag', 'voortgang', 'snacks', 'ritme'];
const DAY_SHORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const DAY_LONG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── State ──────────────────────────────────────────────────────────────────

function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return {
        settings: {
          ...DEFAULT_SETTINGS,
          ...(d.settings || {}),
          cats: { ...DEFAULT_SETTINGS.cats, ...((d.settings || {}).cats || {}) },
        },
        log: Array.isArray(d.log) ? d.log.filter((e) => e && typeof e.t === 'number') : [],
        notified: d.notified || 0,
      };
    }
  } catch { /* storage unavailable or corrupt: start clean */ }
  return { settings: structuredClone(DEFAULT_SETTINGS), log: [], notified: 0 };
}

const state = loadState();
const S = state.settings;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep working in memory */ }
}

const ui = {
  tab: 'vandaag',
  skip: 0,
  forceCat: null,
  weekOffset: 0,
  readoutDay: null,
  confirmReset: false,
  sig: '',
  installEvent: null,
};

// ── Small helpers ──────────────────────────────────────────────────────────

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 3200);
}

function dateLabel(d) {
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function catCounts(entries) {
  const c = { hart: 0, kracht: 0, soepel: 0 };
  for (const e of entries) if (e.cat in c) c[e.cat]++;
  return c;
}

function entryDose(e) {
  if (e.reps != null) return `${e.reps}×`;
  return `${e.secs} s`;
}

function currentSuggestion() {
  const ex = suggest(entriesOn(state.log, new Date()), state.log, S.cats, ui.skip, ui.forceCat);
  return dosed(ex, S.level);
}

function legendHTML(counts) {
  return `<ul class="legend">${CAT_ORDER.map((c) =>
    `<li data-cat="${c}"><span class="swatch"></span>${CATEGORIES[c].name} <b>${counts[c]}</b></li>`).join('')}</ul>`;
}

// ── Audio ──────────────────────────────────────────────────────────────────

let actx;
function beep(freq = 880, dur = 0.12, delay = 0, gain = 0.16) {
  if (!S.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + delay;
    const osc = actx.createOscillator();
    const g = actx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(actx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* no audio: stay silent */ }
}
const chime = () => { beep(660, 0.16, 0); beep(880, 0.16, 0.17); beep(1175, 0.3, 0.34); };

// ── Notifications ──────────────────────────────────────────────────────────

const canNotify = () => !FRAMED && 'Notification' in window;

async function askNotify() {
  if (!canNotify()) { toast('Deze browser ondersteunt geen meldingen.'); return false; }
  let p = Notification.permission;
  if (p === 'default') {
    try { p = await Notification.requestPermission(); } catch { p = 'denied'; }
  }
  if (p !== 'granted') {
    toast('Meldingen zijn geblokkeerd. Zet ze aan in je browserinstellingen.');
    return false;
  }
  return true;
}

async function notify(title, body) {
  if (!S.notify || !canNotify() || Notification.permission !== 'granted') return false;
  const opts = { body, tag: 'snack', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', vibrate: [120, 60, 120] };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification(title, opts);
    else new Notification(title, opts);
    return true;
  } catch {
    try { new Notification(title, opts); return true; } catch { return false; }
  }
}

function remind() {
  const ex = currentSuggestion();
  chime();
  notify('Tijd voor je snack', `${ex.name} · ${doseLabel(ex)}. Sta op, even bewegen, klaar.`);
  toast(`Tijd voor je snack: ${ex.name}`);
}

// ── Vandaag ────────────────────────────────────────────────────────────────

function polar(cx, cy, r, deg) {
  const a = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arc(cx, cy, r, from, to) {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

const STATUS_WORD = { done: 'gedaan', missed: 'gemist', due: 'nu', upcoming: 'komt nog' };

function slotTip(slot) {
  const time = formatTime(slot.start);
  if (slot.status === 'done') {
    const ex = byId(slot.entry.id);
    return `${time} · ${ex ? ex.name : 'snack'} · ${entryDose(slot.entry)}`;
  }
  return `${time} · ${STATUS_WORD[slot.status]}`;
}

function sliceSVG(slots) {
  const C = 180;
  const R = 124;
  const n = slots.length;
  let segs = '';
  let labels = '';
  if (!n) {
    segs = `<circle class="seg" cx="${C}" cy="${C}" r="${R}" style="cursor:default"/>`;
  } else {
    const span = 360 / n;
    const gap = n === 1 ? 0 : Math.min(3, span * 0.18);
    const onHour = slots.filter((s) => s.start.getMinutes() === 0).length;
    const every = n <= 12 ? 1 : onHour <= 12 ? 0 : 2; // 0 = only full hours
    slots.forEach((slot, i) => {
      const from = i * span + gap / 2;
      const to = (i + 1) * span - gap / 2;
      const tip = esc(slotTip(slot));
      const cat = slot.entry ? ` data-cat="${slot.entry.cat}"` : '';
      const d = n === 1 ? arc(C, C, R, 0.01, 359.99) : arc(C, C, R, from, to);
      segs += `<path class="seg is-${slot.status}"${cat} d="${d}" style="--i:${i}" tabindex="0" role="img" aria-label="${tip}" data-act="slot" data-tip="${tip}"><title>${tip}</title></path>`;
      const isHour = slot.start.getMinutes() === 0;
      const show = every === 1 || (every === 0 && isHour) || (every === 2 && isHour && slot.start.getHours() % 2 === 0);
      if (show) {
        const [x, y] = polar(C, C, 163, i * span + span / 2);
        const label = isHour ? String(slot.start.getHours()).padStart(2, '0') : formatTime(slot.start);
        labels += `<text class="hour${slot.status === 'due' ? ' is-now' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${label}</text>`;
      }
    });
  }
  return `<svg class="slice" viewBox="0 0 360 360" aria-label="Snacks van vandaag per tijdvak">
    <g filter="url(#rough)">
      <circle class="peel" cx="${C}" cy="${C}" r="146"/>
      <circle class="peel" cx="${C}" cy="${C}" r="102"/>
      ${segs}
    </g>
    ${labels}
  </svg>`;
}

function viewVandaag() {
  const now = new Date();
  const slots = slotStates(now, S, state.log);
  const today = entriesOn(state.log, now);
  const ex = currentSuggestion();
  const cat = CATEGORIES[ex.cat];
  const line = say(nextUp(now, S, state.log), now, today.length, S.goal, slots.length > 0);
  return `
  <section class="hero" id="hero">
    <div class="slice-wrap">
      ${sliceSVG(slots)}
      <div class="slice-center">
        <p class="eyebrow" id="c-eyebrow"></p>
        <p class="clock" id="c-clock"></p>
        <svg class="squiggle" viewBox="0 0 120 12" aria-hidden="true"><path d="M3 7c9-6 14 5 23 0s14-6 23 0 14 5 23 0 14-6 23 0 13 4 22-1"/></svg>
        <p class="sub" id="c-sub"></p>
      </div>
    </div>
    <div class="hero-foot">
      ${legendHTML(catCounts(today))}
      <span class="tally">${today.length} / ${S.goal} vandaag</span>
    </div>
  </section>

  <div class="say">
    ${partje(line.mood, 78)}
    <p class="say-text hand">${esc(line.text)}</p>
    <svg class="say-arrow" viewBox="0 0 44 50" aria-hidden="true"><path d="M6 4c18 2 30 14 28 38M24 33l10 10 7-13"/></svg>
  </div>

  <section class="card next" data-cat="${ex.cat}">
    <div class="next-head">
      <span class="chip"><span class="swatch"></span>${cat.name} · ${cat.long.toLowerCase()}</span>
      <button class="link" data-act="other">Andere</button>
    </div>
    <h2 class="h-display next-name">${esc(ex.name)}</h2>
    <p class="next-cue">${esc(ex.cue)}</p>
    <p class="next-tip hand">${esc(ex.tip)}</p>
    <div class="next-foot">
      <span class="dose sticker">${doseLabel(ex)}</span>
      <button class="btn primary" data-act="start">Start snack</button>
    </div>
    <div class="catpick" role="group" aria-label="Kies een soort snack">
      ${CAT_ORDER.map((c) => `<button data-act="cat" data-cat="${c}" aria-pressed="${ui.forceCat === c}"><span class="swatch"></span>${CATEGORIES[c].name}</button>`).join('')}
    </div>
  </section>`;
}

function paintCenter(up, now) {
  const hero = $('#hero');
  if (!hero) return;
  let eyebrow = '';
  let clock = '';
  let sub = '';
  if (up.state === 'due') {
    eyebrow = 'Het is tijd';
    clock = 'Nu';
    sub = `snack van ${formatTime(up.slot.start)}`;
  } else if (up.state === 'wait') {
    eyebrow = 'Volgende snack';
    clock = formatCountdown(up.at - now);
    sub = `om ${formatTime(up.at)}`;
  } else if (up.state === 'rest') {
    const hadSlots = slotStates(now, S, state.log).length > 0;
    eyebrow = hadSlots ? 'Klaar voor vandaag' : 'Rustdag';
    clock = formatTime(up.at);
    const days = Math.round((new Date(up.at.getFullYear(), up.at.getMonth(), up.at.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    sub = days === 1 ? 'morgen weer' : `${DAY_LONG[up.at.getDay()]} weer`;
  } else {
    eyebrow = 'Geen ritme';
    clock = '–';
    sub = 'kies je dagen bij Ritme';
  }
  hero.dataset.state = up.state;
  $('#c-eyebrow').textContent = eyebrow;
  const c = $('#c-clock');
  c.textContent = clock;
  c.classList.toggle('is-long', clock.length > 5);
  $('#c-sub').textContent = sub;
}

// ── Voortgang ──────────────────────────────────────────────────────────────

function weekData(offset) {
  const start = addDays(weekStart(new Date()), offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const entries = entriesOn(state.log, day);
    return { day, entries, counts: catCounts(entries), total: entries.length };
  });
}

function readoutText(d) {
  if (!d.total) return `<b>${dateLabel(d.day)}</b> · geen snacks`;
  const parts = CAT_ORDER.filter((c) => d.counts[c]).map((c) => `${CATEGORIES[c].name} ${d.counts[c]}`);
  return `<b>${dateLabel(d.day)}</b> · ${d.total} ${d.total === 1 ? 'snack' : 'snacks'} (${parts.join(', ')})`;
}

function chartHTML() {
  const week = weekData(ui.weekOffset);
  const todayKey = dayKey(new Date());
  const max = Math.max(S.goal, ...week.map((d) => d.total), 1) * 1.15;
  const pct = (n) => (n / max) * 100;
  const from = week[0].day;
  const to = week[6].day;
  const title = ui.weekOffset === 0 ? 'Deze week'
    : `${from.getDate()} ${MONTHS[from.getMonth()]} – ${to.getDate()} ${MONTHS[to.getMonth()]}`;
  const sel = ui.readoutDay && week.find((d) => dayKey(d.day) === ui.readoutDay)
    || week.find((d) => dayKey(d.day) === todayKey)
    || [...week].reverse().find((d) => d.total) || week[0];

  const cols = week.map((d) => {
    const k = dayKey(d.day);
    const segs = CAT_ORDER.filter((c) => d.counts[c])
      .map((c) => `<i data-cat="${c}" style="flex:${d.counts[c]}"></i>`).join('');
    return `<button class="col${k === todayKey ? ' is-today' : ''}" data-act="readout" data-day="${k}" aria-pressed="${k === dayKey(sel.day)}" aria-label="${esc(readoutText(d).replace(/<[^>]+>/g, ''))}">
      <span class="col-plot">
        ${d.total ? `<span class="col-val" style="bottom:calc(${pct(d.total)}% + 3px)">${d.total}</span>` : ''}
        <span class="stack" style="height:${pct(d.total)}%">${segs}</span>
      </span>
      <span class="col-lab">${DAY_SHORT[d.day.getDay()]}</span>
    </button>`;
  }).join('');

  const rows = week.map((d) => `<tr><td>${dateLabel(d.day)}</td><td>${d.counts.hart}</td><td>${d.counts.kracht}</td><td>${d.counts.soepel}</td><td>${d.total}</td></tr>`).join('');
  const sum = catCounts(week.flatMap((d) => d.entries));

  return `
  <section class="card">
    <div class="chart-head">
      <h2 class="chart-title">${title}</h2>
      <div class="chart-nav">
        <button data-act="week" data-dir="-1" aria-label="Vorige week">‹</button>
        <button data-act="week" data-dir="1" aria-label="Volgende week" ${ui.weekOffset >= 0 ? 'disabled' : ''}>›</button>
      </div>
    </div>
    ${legendHTML(sum)}
    <div class="plot">
      <div class="goal-line" style="bottom:calc(${pct(S.goal)}% * (190 - 24) / 190 + 24px)"><span>doel ${S.goal}</span></div>
      ${cols}
    </div>
    <p class="readout" id="readout">${readoutText(sel)}</p>
    <details class="table">
      <summary>Bekijk als tabel</summary>
      <table>
        <thead><tr><th>Dag</th><th>Hart</th><th>Kracht</th><th>Soepel</th><th>Totaal</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </details>
  </section>`;
}

function viewVoortgang() {
  const now = new Date();
  const log = state.log;
  const week = weekData(0);
  const weekTotal = week.reduce((n, d) => n + d.total, 0);
  const secs = log.reduce((n, e) => n + (e.secs || 0), 0);
  const mins = Math.round(secs / 60);

  const records = EXERCISES.filter((e) => e.mode === 'reps' && e.reps == null).map((e) => {
    const best = Math.max(0, ...log.filter((l) => l.id === e.id && l.reps != null).map((l) => l.reps));
    return best ? `<li data-cat="${e.cat}"><span class="swatch"></span><span class="grow name">${esc(e.name)}</span><span class="val">${best}×</span></li>` : '';
  }).join('');

  const recent = [...log].sort((a, b) => b.t - a.t).slice(0, 12).map((e) => {
    const ex = byId(e.id);
    const d = new Date(e.t);
    const when = dayKey(d) === dayKey(now) ? 'vandaag' : dateLabel(d);
    return `<li data-cat="${e.cat}"><span class="swatch"></span>
      <span class="grow"><span class="name">${esc(ex ? ex.name : 'Snack')}</span><br><span class="meta">${when} ${formatTime(d)} · ${entryDose(e)}</span></span>
      <button class="icon-btn" data-act="del" data-t="${e.t}" aria-label="Verwijder ${esc(ex ? ex.name : 'snack')} van ${when} ${formatTime(d)}">×</button></li>`;
  }).join('');

  return `
  <section class="tiles">
    <div class="tile t-a"><div class="num">${streak(now, S, log)}</div><div class="lab">dagen op rij je doel gehaald</div></div>
    <div class="tile t-b"><div class="num">${weekTotal}</div><div class="lab">snacks deze week</div></div>
    <div class="tile t-c"><div class="num">${log.length}</div><div class="lab">snacks in totaal</div></div>
    <div class="tile t-d"><div class="num">${mins}</div><div class="lab">minuten bewogen</div></div>
  </section>
  ${chartHTML()}
  ${records ? `<section class="card"><h2 class="section-title">Records</h2><ul class="rows">${records}</ul></section>` : ''}
  <section class="card">
    <h2 class="section-title">Laatste snacks</h2>
    ${recent ? `<ul class="rows">${recent}</ul>` : `<div class="empty-state">${partje('slaap', 96)}<p class="hand">Nog niets gelogd. Je eerste snack duurt nog geen minuut.</p></div>`}
  </section>`;
}

// ── Snacks: theorie + bibliotheek ──────────────────────────────────────────

function viewSnacks() {
  const lib = CAT_ORDER.map((c) => {
    const cat = CATEGORIES[c];
    const items = EXERCISES.filter((e) => e.cat === c).map((raw) => {
      const e = dosed(raw, S.level);
      return `<li><button class="row" data-act="open" data-id="${e.id}">
        <span class="grow"><span class="name">${esc(e.name)}</span>${e.src === 'hg' ? '<span class="tag">Huberman</span>' : ''}<br><span class="meta">${esc(e.cue)}</span></span>
        <span class="val">${doseLabel(e)}</span></button></li>`;
    }).join('');
    return `<section class="card lib" data-cat="${c}">
      <div class="lib-head"><h2 class="section-title"><span class="swatch"></span>${cat.name}</h2><p>${cat.blurb}</p></div>
      <ul class="rows">${items}</ul>
    </section>`;
  }).join('');

  return `
  <section class="card prose theory">
    <div class="peek">${partje('hoi', 74)}</div>
    <p class="eyebrow">De theorie in één minuut</p>
    <h2 class="h-display" style="margin-top:8px">Klein hapje, <span class="hl">vaak.</span></h2>
    <p class="lead" style="margin-top:14px">Een exercise snack is een heel korte inspanning, los van je gewone training.</p>
    <p>Andrew Huberman beschrijft ze in zijn podcast als een idee van inspanningsfysioloog Andy Galpin: een manier om je conditie te behouden of te verbeteren, juist ook in weken waarin sporten er niet van komt.</p>
    <div class="theory-pair">
      <div class="theory-kind" data-cat="hart"><h3>1 · Hart</h3><p>Cardiovasculair. Heel kort en vlot: 100 jumping jacks, of een trap op zo snel als veilig kan. Twintig seconden tot anderhalve minuut.</p></div>
      <div class="theory-kind" data-cat="kracht"><h3>2 · Kracht</h3><p>Spieruithouding. Eén tot twee minuten volhouden: een wall sit, een plank, zoveel push-ups of sit-ups als je netjes kunt.</p></div>
    </div>
    <ul class="rules">
      <li>Je doet ze zonder warming-up. Kies dus bewegingen die veilig voelen: niet struikelen, niets forceren in je rug of knie.</li>
      <li>Begin rustig en zoek wat voor jou werkt.</li>
      <li>Ze zitten je gewone training niet in de weg.</li>
    </ul>
    <div class="fineprint">
      <p><b>Wat deze app eraan toevoegt.</b> Huberman heeft het over één of een paar snacks per week, wanneer het uitkomt. Het uurritme is een keuze van deze app, bedoeld om lang zitten te doorbreken. De soort <span data-cat="soepel"><span class="swatch"></span> Soepel</span> hoort ook niet bij hun twee soorten: die is erbij gezet omdat je lijf na een uur zitten vooral uit de knoop wil.</p>
      <p>Snack is niet verbonden aan Huberman Lab, Andy Galpin of Strength Side en geeft geen medisch advies. Bron: <a href="https://www.youtube.com/watch?v=fChURwct1g0" target="_blank" rel="noopener">Huberman over exercise snacks</a>.</p>
    </div>
  </section>
  ${lib}`;
}

// ── Ritme: instellingen ────────────────────────────────────────────────────

function segCtl(key, options, value) {
  return `<div class="seg-ctl" role="group">${options.map(([v, label]) =>
    `<button data-act="set" data-key="${key}" data-val="${v}" aria-pressed="${String(value) === String(v)}">${label}</button>`).join('')}</div>`;
}

function viewRitme() {
  const hours = (from, to, sel) => {
    let out = '';
    for (let h = from; h <= to; h++) out += `<option value="${h}" ${h === sel ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`;
    return out;
  };
  const dayBtns = [1, 2, 3, 4, 5, 6, 0].map((d) =>
    `<button data-act="day" data-day="${d}" aria-pressed="${S.days.includes(d)}" aria-label="${DAY_LONG[d]}">${DAY_SHORT[d]}</button>`).join('');
  const slotsPerDay = Math.ceil(((S.endHour - S.startHour) * 60) / S.intervalMin);
  const granted = canNotify() && Notification.permission === 'granted';

  const reminders = FRAMED ? `
    <p class="note"><b>Dit is een voorvertoning.</b> Meldingen, de agenda-export en installeren werken pas in de echte app. Terwijl deze pagina open staat hoor je wel het signaal.</p>
    <div class="field" style="margin-top:14px"><div><div class="lab">Geluid</div><div class="hint">Signaal bij een nieuwe snack en in de timer</div></div>
      <button class="switch" role="switch" aria-checked="${S.sound}" data-act="toggle" data-key="sound" aria-label="Geluid"></button></div>` : `
    <div class="field"><div><div class="lab">Meldingen</div><div class="hint">${canNotify() ? 'Een melding bij elk tijdvak' : 'Niet beschikbaar in deze browser'}</div></div>
      <button class="switch" role="switch" aria-checked="${S.notify && granted}" data-act="toggle" data-key="notify" aria-label="Meldingen" ${canNotify() ? '' : 'disabled'}></button></div>
    <div class="field"><div><div class="lab">Geluid</div><div class="hint">Signaal bij een nieuwe snack en in de timer</div></div>
      <button class="switch" role="switch" aria-checked="${S.sound}" data-act="toggle" data-key="sound" aria-label="Geluid"></button></div>
    <p class="note"><b>Goed om te weten.</b> Een web-app kan zichzelf niet wekken als hij helemaal gesloten is. Meldingen komen dus alleen zolang Snack open staat of op de achtergrond draait. Wil je ze altijd, zet je ritme dan in je agenda: die geeft elk tijdvak een melding, ook als Snack dicht is.</p>
    <div class="btn-row">
      <button class="btn small" data-act="test">Test melding</button>
      <button class="btn small" data-act="ics">Zet in agenda (.ics)</button>
      ${ui.installEvent ? '<button class="btn small primary" data-act="install">Installeer Snack</button>' : ''}
    </div>`;

  return `
  <section class="card">
    <h2 class="section-title">Ritme <span class="hand aside">jouw dag, jouw tempo</span></h2>
    <div class="field"><div class="lab">Van</div><select data-set="startHour" aria-label="Starttijd">${hours(5, 22, S.startHour)}</select></div>
    <div class="field"><div class="lab">Tot</div><select data-set="endHour" aria-label="Eindtijd">${hours(S.startHour + 1, 24, S.endHour).replace('24:00', '00:00')}</select></div>
    <div class="field stacked"><div><div class="lab">Elke</div><div class="hint">${slotsPerDay} tijdvakken per dag</div></div>
      ${segCtl('intervalMin', [[30, '30 min'], [45, '45 min'], [60, 'uur'], [90, '1½ uur'], [120, '2 uur']], S.intervalMin)}</div>
    <div class="field stacked"><div class="lab">Dagen</div><div class="days" role="group" aria-label="Actieve dagen">${dayBtns}</div></div>
    <div class="field"><div><div class="lab">Dagdoel</div><div class="hint">Telt voor je reeks</div></div>
      <div class="stepper"><button data-act="goal" data-dir="-1" aria-label="Minder">−</button><output aria-live="polite">${S.goal}</output><button data-act="goal" data-dir="1" aria-label="Meer">+</button></div></div>
  </section>

  <section class="card">
    <h2 class="section-title">Snacks</h2>
    <div class="field stacked"><div><div class="lab">Niveau</div><div class="hint">Schaalt tijden en herhalingen</div></div>
      ${segCtl('level', [['rustig', 'Rustig'], ['normaal', 'Normaal'], ['pittig', 'Pittig']], S.level)}</div>
    ${CAT_ORDER.map((c) => `<div class="field" data-cat="${c}"><div><div class="lab"><span class="swatch"></span> ${CATEGORIES[c].name}</div><div class="hint">${CATEGORIES[c].blurb}</div></div>
      <button class="switch" role="switch" aria-checked="${S.cats[c]}" data-act="catset" data-cat="${c}" aria-label="${CATEGORIES[c].name}"></button></div>`).join('')}
  </section>

  <section class="card">
    <h2 class="section-title">Herinneringen</h2>
    ${reminders}
  </section>

  <section class="card">
    <h2 class="section-title">Weergave</h2>
    <div class="field stacked">${segCtl('theme', [['auto', 'Automatisch'], ['light', 'Licht'], ['dark', 'Donker']], S.theme)}</div>
  </section>

  ${FRAMED ? '' : `<section class="card prose">
    <h2 class="section-title">Op je beginscherm</h2>
    <p><b>iPhone:</b> open Snack in Safari, tik op Deel en kies ‘Zet op beginscherm’.</p>
    <p><b>Android:</b> open het menu van Chrome en kies ‘App installeren’.</p>
  </section>`}

  <section class="card">
    <h2 class="section-title">Gegevens</h2>
    <p class="hint" style="color:var(--ink-2);font-size:14px">Alles staat alleen op dit apparaat, in deze browser.</p>
    <div class="btn-row">
      <button class="btn small" data-act="reset">${ui.confirmReset ? 'Zeker weten? Tik nog eens' : 'Wis alle snacks'}</button>
      ${ui.confirmReset ? '<button class="btn small" data-act="reset-cancel">Annuleer</button>' : ''}
    </div>
  </section>`;
}

// ── Render + routing ───────────────────────────────────────────────────────

const VIEWS = { vandaag: viewVandaag, voortgang: viewVoortgang, snacks: viewSnacks, ritme: viewRitme };

function signature(now) {
  return [dayKey(now), state.log.length, slotStates(now, S, state.log).map((s) => s.status[0]).join('')].join('|');
}

function render() {
  const now = new Date();
  const view = $('#view');
  view.innerHTML = `<div class="view">${VIEWS[ui.tab]()}</div>`;
  document.querySelectorAll('.tabs a').forEach((a) => {
    if (a.dataset.tab === ui.tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $('#top-date').textContent = dateLabel(now);
  const st = streak(now, S, state.log);
  const pill = $('#top-streak');
  pill.hidden = st < 1;
  pill.textContent = `${st} ${st === 1 ? 'dag' : 'dagen'}`;
  pill.title = 'Dagen op rij je dagdoel gehaald';
  ui.sig = signature(now);
  if (ui.tab === 'vandaag') paintCenter(nextUp(now, S, state.log), now);
}

/** Re-render without replaying the entrance animation or losing scroll. */
function refresh() {
  const y = window.scrollY;
  render();
  $('.view').classList.remove('view');
  window.scrollTo(0, y);
}

function route() {
  const name = location.hash.replace('#', '');
  const tab = TABS.includes(name) ? name : 'vandaag';
  const changed = tab !== ui.tab;
  ui.tab = tab;
  ui.confirmReset = false;
  render();
  if (changed) window.scrollTo(0, 0);
}

function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'auto') root.removeAttribute('data-theme');
  else root.dataset.theme = S.theme;
  const dark = S.theme === 'dark' || (S.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  $('#theme-color').setAttribute('content', dark ? '#17140F' : '#F3EDE2');
}

// ── Tick: countdown + reminders ────────────────────────────────────────────

function tick() {
  const now = new Date();
  const up = nextUp(now, S, state.log);
  const due = up.state === 'due';
  const title = due ? '● Tijd voor je snack' : 'Snack';
  if (document.title !== title) document.title = title;
  try {
    if (due) navigator.setAppBadge?.(1); else navigator.clearAppBadge?.();
  } catch { /* badge not supported */ }

  if (due) {
    const id = up.slot.start.getTime();
    if (state.notified !== id) {
      state.notified = id;
      save();
      // Only announce a slot that has just opened, and never over a running snack.
      if (now.getTime() - id < 120000 && !P) remind();
    }
  }

  if (ui.tab === 'vandaag' && !P) {
    if (signature(now) !== ui.sig) refresh();
    else paintCenter(up, now);
  }
}

// ── Player ─────────────────────────────────────────────────────────────────

const FACTS = [
  'Een cardio-snack mag heel kort zijn: twintig seconden tot anderhalve minuut is genoeg.',
  'Snacks doe je zonder warming-up. Veilig gaat daarom altijd voor snel.',
  'Volgens Huberman zitten snacks je gewone training niet in de weg.',
  'Spieruithouding is hoe lang je iets volhoudt: een wall sit, een plank, een reeks push-ups.',
  'Geen tijd om te sporten deze week? Dan zijn snacks er juist voor.',
  'Begin rustig en zoek wat voor jou werkt. Dat is het hele recept.',
];

let P = null; // the running player, or null
let wakeLock = null;

function playerEl() { return $('#player'); }

function openPlayer(rawOrDosed) {
  const ex = dosed(byId(rawOrDosed.id), S.level);
  const prev = [...state.log].reverse().find((e) => e.id === ex.id && e.reps != null);
  P = {
    ex,
    phase: 'intro',
    startedAt: 0,
    pausedAt: 0,
    pausedTotal: 0,
    lastWhole: null,
    switched: false,
    reps: ex.reps ?? (prev ? prev.reps : 10),
    prev: prev ? prev.reps : null,
    timer: null,
    lastFocus: document.activeElement,
  };
  const el = playerEl();
  el.dataset.cat = ex.cat;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  paintPlayer();
}

function closePlayer() {
  if (!P) return;
  clearInterval(P.timer);
  const back = P.lastFocus;
  P = null;
  playerEl().hidden = true;
  playerEl().innerHTML = '';
  document.body.style.overflow = '';
  try { wakeLock?.release(); } catch { /* already released */ }
  wakeLock = null;
  render();
  if (back && document.contains(back)) back.focus?.();
}

function elapsedMs() {
  if (!P.startedAt) return 0;
  const end = P.pausedAt || Date.now();
  return end - P.startedAt - P.pausedTotal;
}

function topBar() {
  const cat = CATEGORIES[P.ex.cat];
  return `<div class="p-top"><span class="p-cat">${cat.name} · ${cat.long}</span>
    <button class="p-close" data-act="p-close" aria-label="Sluiten">×</button></div>`;
}

function paintPlayer() {
  const { ex, phase } = P;
  let body = '';
  if (phase === 'intro') {
    body = `
      <h2 class="p-name">${esc(ex.name)}</h2>
      <p class="p-cue">${esc(ex.cue)}</p>
      <ol class="p-steps">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <p class="p-tip hand">${esc(ex.tip)}</p>
      ${P.prev != null && ex.reps == null ? `<p class="p-prev">Vorige keer: ${P.prev}×</p>` : ''}
      <div class="p-foot">
        <button class="btn ghost" data-act="p-other">Andere</button>
        <button class="btn primary" data-act="p-start">Start · ${doseLabel(ex)}</button>
      </div>`;
  } else if (phase === 'prep') {
    body = `
      <div class="p-body"><div class="p-big" id="p-num">3</div><p class="p-cheer hand">Maak je klaar…</p><p class="p-sub">${esc(ex.name)}</p></div>
      <div class="p-foot"><button class="btn" data-act="p-skip-prep">Sla over</button></div>`;
  } else if (phase === 'run' && ex.mode === 'timer') {
    body = `
      <div class="p-body">
        <div class="p-big" id="p-num">${ex.secs}</div>
        <p class="p-label" id="p-label">${ex.perSide ? 'Kant 1' : esc(ex.name)}</p>
        <div class="p-bar" role="progressbar" aria-label="Voortgang" aria-valuemin="0" aria-valuemax="${ex.secs}" id="p-bar"><i></i></div>
        <p class="p-cheer hand" id="p-cheer">Daar gaan we.</p>
      </div>
      <div class="p-foot">
        <button class="btn" data-act="p-pause" id="p-pause">Pauze</button>
        <button class="btn primary" data-act="p-finish">Klaar</button>
      </div>`;
  } else if (phase === 'run') {
    const target = ex.reps == null ? 'Max' : `${ex.reps}×`;
    body = `
      <div class="p-body">
        <div class="p-big${ex.reps == null ? ' is-word' : ''}">${target}</div>
        <p class="p-label">${ex.perSide ? 'per kant' : esc(ex.name)}</p>
        <p class="p-sub" id="p-watch">0:00</p>
        <div class="p-stepper" role="group" aria-label="Aantal gedaan">
          <button data-act="p-reps" data-dir="-1" aria-label="Eén minder">−</button>
          <output id="p-reps" aria-live="polite">${P.reps}</output>
          <button data-act="p-reps" data-dir="1" aria-label="Eén meer">+</button>
        </div>
        <p class="p-cheer hand">${ex.reps == null ? 'Tel mee. Netjes gaat voor veel.' : 'Meer of minder gedaan? Pas het aan.'}</p>
      </div>
      <div class="p-foot"><button class="btn primary" data-act="p-finish">Klaar</button></div>`;
  } else {
    const now = new Date();
    const n = entriesOn(state.log, now).length;
    const up = nextUp(now, S, state.log);
    const next = up.state === 'wait' ? `Volgende snack om ${formatTime(up.at)}.`
      : up.state === 'rest' ? 'Dat was het laatste tijdvak van vandaag.' : '';
    const goalHit = n === S.goal;
    const word = goalHit ? 'Doel!' : DONE_WORDS[state.log.length % DONE_WORDS.length];
    const bits = Array.from({ length: 18 }, (_, i) =>
      `<i style="left:${(i * 37 + 11) % 100}%;--d:${(i % 6) * 0.12}s;--r:${(i * 67) % 360}deg;--t:${1.5 + (i % 5) * 0.28}s"></i>`).join('');
    body = `
      <div class="confetti" aria-hidden="true">${bits}</div>
      <div class="p-body">
        ${partje('top', 150)}
        <div class="p-big is-word pop">${word}</div>
        <p class="p-done-line hand">Snack ${n} van ${S.goal} vandaag</p>
        <p class="p-sub">${esc(P.ex.name)} · ${entryDose(P.entry)}${next ? ` · ${next}` : ''}</p>
        <p class="p-fact">${FACTS[state.log.length % FACTS.length]}</p>
      </div>
      <div class="p-foot"><button class="btn primary" data-act="p-close">Terug aan het werk</button></div>`;
  }
  const doodle = `<svg class="p-doodle" viewBox="0 0 300 300" aria-hidden="true"><g filter="url(#rough-lg)">
    <circle cx="150" cy="150" r="140"/><circle cx="150" cy="150" r="104"/><circle cx="150" cy="150" r="66"/>
    <path d="M150 46v208M60 98l180 104M60 202l180-104"/></g></svg>`;
  playerEl().innerHTML = `${doodle}<div class="p-inner">${topBar()}${body}</div>`;
  const focus = $('.p-foot .btn.primary', playerEl()) || $('.p-foot .btn', playerEl());
  focus?.focus({ preventScroll: true });
}

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* not available */ }
}

function startRun() {
  P.phase = 'run';
  P.startedAt = Date.now();
  P.pausedAt = 0;
  P.pausedTotal = 0;
  P.lastWhole = null;
  paintPlayer();
  beep(880, 0.18);
  clearInterval(P.timer);
  P.timer = setInterval(runTick, 200);
  runTick();
}

function startPlayer() {
  keepAwake();
  if (P.ex.mode !== 'timer') return startRun();
  P.phase = 'prep';
  P.startedAt = Date.now();
  paintPlayer();
  beep(660, 0.1);
  clearInterval(P.timer);
  P.timer = setInterval(() => {
    const left = 3 - Math.floor((Date.now() - P.startedAt) / 1000);
    if (left <= 0) return startRun();
    const num = $('#p-num');
    if (num && num.textContent !== String(left)) { num.textContent = left; beep(660, 0.1); }
  }, 100);
}

function runTick() {
  if (!P || P.phase !== 'run' || P.pausedAt) return;
  const ms = elapsedMs();
  const { ex } = P;
  if (ex.mode === 'timer') {
    const total = ex.secs * 1000;
    const left = Math.max(0, total - ms);
    const whole = Math.ceil(left / 1000);
    if (whole !== P.lastWhole) {
      P.lastWhole = whole;
      const num = $('#p-num');
      if (num) num.textContent = whole;
      if (whole > 0 && whole <= 3) beep(660, 0.1);
      const ch = $('#p-cheer');
      const text = cheer(ms / total, whole, ex.perSide);
      if (ch && ch.textContent !== text) ch.textContent = text;
    }
    const bar = $('#p-bar');
    if (bar) {
      bar.firstElementChild.style.width = `${Math.min(100, (ms / total) * 100)}%`;
      bar.setAttribute('aria-valuenow', Math.min(ex.secs, Math.floor(ms / 1000)));
    }
    if (ex.perSide && !P.switched && ms >= total / 2) {
      P.switched = true;
      beep(990, 0.14); beep(990, 0.14, 0.2);
      try { navigator.vibrate?.(200); } catch { /* no vibration */ }
      const label = $('#p-label');
      if (label) label.textContent = 'Wissel · kant 2';
    }
    if (left <= 0) finish();
  } else {
    const s = Math.floor(ms / 1000);
    const w = $('#p-watch');
    if (w) w.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}

function finish() {
  if (!P || P.phase !== 'run') return;
  clearInterval(P.timer);
  const { ex } = P;
  const secs = Math.max(1, Math.round(elapsedMs() / 1000));
  const entry = { t: Date.now(), id: ex.id, cat: ex.cat, secs: ex.mode === 'timer' ? Math.min(secs, ex.secs) : secs };
  if (ex.mode === 'reps') entry.reps = P.reps;
  state.log.push(entry);
  save();
  ui.skip = 0;
  ui.forceCat = null;
  P.entry = entry;
  P.phase = 'done';
  paintPlayer();
  chime();
  try { navigator.vibrate?.([80, 60, 160]); } catch { /* no vibration */ }
  try { wakeLock?.release(); } catch { /* already released */ }
  wakeLock = null;
}

// ── Actions ────────────────────────────────────────────────────────────────

function downloadICS() {
  const text = buildICS(S);
  if (!text) { toast('Kies eerst minstens één dag.'); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'snack-ritme.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Open het bestand om je ritme aan je agenda toe te voegen.');
}

const ACTIONS = {
  start: () => openPlayer(currentSuggestion()),
  other: () => { ui.skip++; refresh(); },
  cat: (el) => { ui.forceCat = ui.forceCat === el.dataset.cat ? null : el.dataset.cat; ui.skip = 0; refresh(); },
  slot: (el) => toast(el.dataset.tip),
  open: (el) => openPlayer(byId(el.dataset.id)),

  readout: (el) => { ui.readoutDay = el.dataset.day; refresh(); },
  week: (el) => { ui.weekOffset = Math.min(0, ui.weekOffset + Number(el.dataset.dir)); ui.readoutDay = null; refresh(); },
  del: (el) => {
    const t = Number(el.dataset.t);
    const i = state.log.findIndex((e) => e.t === t);
    if (i >= 0) { state.log.splice(i, 1); save(); refresh(); toast('Snack verwijderd.'); }
  },

  set: (el) => {
    const { key, val } = el.dataset;
    S[key] = key === 'intervalMin' ? Number(val) : val;
    save();
    if (key === 'theme') applyTheme();
    refresh();
  },
  day: (el) => {
    const d = Number(el.dataset.day);
    S.days = S.days.includes(d) ? S.days.filter((x) => x !== d) : [...S.days, d];
    save(); refresh();
  },
  goal: (el) => { S.goal = Math.min(24, Math.max(1, S.goal + Number(el.dataset.dir))); save(); refresh(); },
  catset: (el) => {
    const c = el.dataset.cat;
    const on = CAT_ORDER.filter((x) => S.cats[x]);
    if (S.cats[c] && on.length === 1) { toast('Houd minstens één soort aan.'); return; }
    S.cats[c] = !S.cats[c];
    if (ui.forceCat === c) ui.forceCat = null;
    save(); refresh();
  },
  toggle: async (el) => {
    const { key } = el.dataset;
    if (key === 'notify') {
      const turnOn = !(S.notify && Notification.permission === 'granted');
      S.notify = turnOn ? await askNotify() : false;
    } else {
      S[key] = !S[key];
      if (key === 'sound' && S.sound) beep(880, 0.15);
    }
    save(); refresh();
  },
  test: async () => {
    chime();
    const ex = currentSuggestion();
    const sent = await notify('Tijd voor je snack', `${ex.name} · ${doseLabel(ex)}. Zo ziet je herinnering eruit.`);
    toast(sent ? 'Melding verstuurd.' : 'Zet eerst Meldingen aan om een melding te krijgen.');
  },
  ics: downloadICS,
  install: async () => {
    const ev = ui.installEvent;
    if (!ev) return;
    ev.prompt();
    try { await ev.userChoice; } catch { /* dismissed */ }
    ui.installEvent = null;
    refresh();
  },
  reset: () => {
    if (!ui.confirmReset) { ui.confirmReset = true; refresh(); return; }
    state.log.length = 0;
    state.notified = 0;
    ui.confirmReset = false;
    save(); refresh();
    toast('Alle snacks zijn gewist.');
  },
  'reset-cancel': () => { ui.confirmReset = false; refresh(); },

  'p-close': closePlayer,
  'p-start': startPlayer,
  'p-skip-prep': startRun,
  'p-other': () => {
    const list = EXERCISES.filter((e) => e.cat === P.ex.cat);
    const i = list.findIndex((e) => e.id === P.ex.id);
    const back = P.lastFocus;
    openPlayer(list[(i + 1) % list.length]);
    P.lastFocus = back;
  },
  'p-pause': () => {
    if (P.pausedAt) {
      P.pausedTotal += Date.now() - P.pausedAt;
      P.pausedAt = 0;
      $('#p-pause').textContent = 'Pauze';
    } else {
      P.pausedAt = Date.now();
      $('#p-pause').textContent = 'Verder';
    }
  },
  'p-finish': finish,
  'p-reps': (el) => {
    P.reps = Math.min(999, Math.max(0, P.reps + Number(el.dataset.dir)));
    $('#p-reps').textContent = P.reps;
  },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el);
});

document.addEventListener('change', (ev) => {
  const el = ev.target.closest('[data-set]');
  if (!el) return;
  S[el.dataset.set] = Number(el.value);
  if (S.endHour <= S.startHour) S.endHour = Math.min(24, S.startHour + 1);
  save(); refresh();
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && P) closePlayer();
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('.seg[data-act]')) {
    ev.preventDefault();
    toast(ev.target.dataset.tip);
  }
});

window.addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  ui.installEvent = ev;
  if (ui.tab === 'ritme') refresh();
});

// ── Boot ───────────────────────────────────────────────────────────────────

applyTheme();
route();
tick();
setInterval(tick, 1000);

if (!FRAMED && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data?.type === 'start-snack' && !P) openPlayer(currentSuggestion());
  });
}

// Opened from a notification or the app shortcut: go straight to the snack.
try {
  const params = new URLSearchParams(location.search);
  if (params.get('snack') === 'nu') {
    history.replaceState(null, '', location.pathname + location.hash);
    openPlayer(currentSuggestion());
  }
} catch { /* no query string support here */ }
