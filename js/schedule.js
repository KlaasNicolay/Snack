// Pure scheduling logic: no DOM, no storage. Everything takes `now` explicitly
// so it can be tested with fixed dates.

export const DEFAULT_SETTINGS = {
  startHour: 9,
  endHour: 18,
  intervalMin: 60,
  days: [1, 2, 3, 4, 5], // Date#getDay(): 0 = zondag
  goal: 6,
  level: 'normaal', // rustig | normaal | pittig
  cats: { hart: true, kracht: true, soepel: true },
  sound: true,
  notify: false,
  theme: 'auto', // auto | light | dark
};

const DAY_MS = 86400000;

export function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function dayKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function atMinutes(day, minutes) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
}

/** Minutes-of-day at which a slot starts, for an active day. */
export function slotMinutes(s) {
  const out = [];
  const end = s.endHour * 60;
  for (let m = s.startHour * 60; m < end; m += s.intervalMin) out.push(m);
  return out;
}

/** The snack slots of one calendar day. Empty on a day that is switched off. */
export function slotsForDay(day, s) {
  if (!s.days.includes(day.getDay())) return [];
  const endMin = s.endHour * 60;
  return slotMinutes(s).map((m) => ({
    start: atMinutes(day, m),
    end: atMinutes(day, Math.min(m + s.intervalMin, endMin)),
  }));
}

export function entriesOn(log, day) {
  const from = startOfDay(day).getTime();
  const to = addDays(day, 1).getTime();
  return log.filter((e) => e.t >= from && e.t < to);
}

/**
 * Today's slots with a status each:
 * done (a snack was logged inside it), missed, due (running now, not done), upcoming.
 */
export function slotStates(now, s, log) {
  const t = now.getTime();
  return slotsForDay(now, s).map((slot) => {
    const a = slot.start.getTime();
    const b = slot.end.getTime();
    const entry = log.find((e) => e.t >= a && e.t < b) || null;
    let status;
    if (entry) status = 'done';
    else if (t >= b) status = 'missed';
    else if (t >= a) status = 'due';
    else status = 'upcoming';
    return { ...slot, status, entry };
  });
}

/**
 * What the home screen should show:
 *  { state: 'due',  slot }        the current slot is open and not done yet
 *  { state: 'wait', at }          next slot is later today
 *  { state: 'rest', at }          next slot is on another day
 *  { state: 'off' }               no active days at all
 */
export function nextUp(now, s, log) {
  const t = now.getTime();
  const today = slotStates(now, s, log);
  const due = today.find((x) => x.status === 'due');
  if (due) return { state: 'due', slot: due };
  const later = today.find((x) => x.start.getTime() > t);
  if (later) return { state: 'wait', at: later.start };
  for (let i = 1; i <= 7; i++) {
    const slots = slotsForDay(addDays(now, i), s);
    if (slots.length) return { state: 'rest', at: slots[0].start };
  }
  return { state: 'off' };
}

/**
 * Consecutive days on which the daily goal was reached. Today only adds to the
 * streak (it is not over yet); days that are switched off never break it.
 */
export function streak(now, s, log) {
  const counts = new Map();
  for (const e of log) {
    const k = dayKey(new Date(e.t));
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const goal = Math.max(1, s.goal);
  let n = 0;
  for (let i = 0; i < 730; i++) {
    const day = addDays(now, -i);
    const met = (counts.get(dayKey(day)) || 0) >= goal;
    if (met) n++;
    else if (i === 0) continue;
    else if (!s.days.includes(day.getDay())) continue;
    else break;
  }
  return n;
}

/** Monday of the week `day` falls in. */
export function weekStart(day) {
  const d = startOfDay(day);
  const shift = (d.getDay() + 6) % 7;
  return addDays(d, -shift);
}

/** mm:ss, or h:mm:ss from one hour up. */
export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}

export function formatTime(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

export { DAY_MS };
