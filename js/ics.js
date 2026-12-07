// Builds an iCalendar file with one weekly-repeating event per snack slot.
// A calendar app can fire these alarms even when Snack itself is closed.

import { slotMinutes, addDays } from './schedule.js';

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const p = (n) => String(n).padStart(2, '0');

function localStamp(d) {
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
}

function utcStamp(d) {
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

export function buildICS(settings, now = new Date()) {
  const days = [...settings.days].sort((a, b) => a - b);
  if (!days.length) return null;

  // First active day from today on: DTSTART has to fall on a BYDAY day.
  let first = now;
  for (let i = 0; i < 7 && !days.includes(first.getDay()); i++) first = addDays(now, i + 1);

  const byday = days.map((d) => BYDAY[d]).join(',');
  const stamp = utcStamp(now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Snack//Movement snacks//NL',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Snack',
  ];
  for (const m of slotMinutes(settings)) {
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate(), 0, m);
    lines.push(
      'BEGIN:VEVENT',
      `UID:snack-${p(Math.floor(m / 60))}${p(m % 60)}@snack.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${localStamp(start)}`,
      'DURATION:PT5M',
      `RRULE:FREQ=WEEKLY;BYDAY=${byday}`,
      'SUMMARY:Movement snack',
      'DESCRIPTION:Sta op. Eén minuut bewegen. Open Snack voor je oefening.',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Tijd voor je movement snack',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
