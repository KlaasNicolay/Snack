import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, slotsForDay, slotStates, nextUp, streak, weekStart, formatCountdown, dayKey,
} from '../js/schedule.js';
import { buildICS } from '../js/ics.js';
import { EXERCISES, CATEGORIES, dosed, doseLabel, suggest } from '../js/exercises.js';

const S = { ...DEFAULT_SETTINGS }; // 09–18, hourly, ma–vr, doel 6
const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min);
const entry = (date, id = 'plank', cat = 'kracht') => ({ t: date.getTime(), id, cat, secs: 45 });

// 7 dec 2026 is a Monday.
const MON = [2026, 12, 7];

test('a working day has one slot per hour between start and end', () => {
  const slots = slotsForDay(at(...MON), S);
  assert.equal(slots.length, 9);
  assert.equal(slots[0].start.getHours(), 9);
  assert.equal(slots[8].start.getHours(), 17);
  assert.equal(slots[8].end.getHours(), 18);
});

test('days that are switched off have no slots', () => {
  assert.equal(slotsForDay(at(2026, 12, 12), S).length, 0); // zaterdag
});

test('the last slot is cut off at the end time', () => {
  const slots = slotsForDay(at(...MON), { ...S, intervalMin: 90, startHour: 9, endHour: 13 });
  assert.deepEqual(slots.map((s) => [s.start.getHours(), s.start.getMinutes()]), [[9, 0], [10, 30], [12, 0]]);
  assert.equal(slots[2].end.getHours(), 13);
});

test('slot statuses: done, missed, due, upcoming', () => {
  const log = [entry(at(...MON, 9, 20))];
  const states = slotStates(at(...MON, 11, 30), S, log).map((s) => s.status);
  assert.deepEqual(states.slice(0, 4), ['done', 'missed', 'due', 'upcoming']);
});

test('nextUp is due while the current slot is open, then waits for the next', () => {
  const now = at(...MON, 11, 30);
  assert.equal(nextUp(now, S, []).state, 'due');
  const after = nextUp(now, S, [entry(at(...MON, 11, 5))]);
  assert.equal(after.state, 'wait');
  assert.equal(after.at.getHours(), 12);
});

test('nextUp before the first slot waits for it', () => {
  const up = nextUp(at(...MON, 7, 0), S, []);
  assert.equal(up.state, 'wait');
  assert.equal(up.at.getHours(), 9);
});

test('nextUp after the last slot rests until the next active day', () => {
  const up = nextUp(at(2026, 12, 11, 19, 0), S, []); // vrijdagavond
  assert.equal(up.state, 'rest');
  assert.equal(dayKey(up.at), '2026-12-14'); // maandag
  assert.equal(up.at.getHours(), 9);
});

test('nextUp is off when no day is active', () => {
  assert.equal(nextUp(at(...MON, 10), { ...S, days: [] }, []).state, 'off');
});

test('streak counts goal days, skips the weekend, and lets today still be open', () => {
  const day = (d, n) => Array.from({ length: n }, (_, i) => entry(at(2026, 12, d, 9 + i, 5)));
  // do 3, vr 4: doel gehaald; weekend niets; ma 7: nog 2 gedaan.
  const log = [...day(3, 6), ...day(4, 6), ...day(7, 2)];
  assert.equal(streak(at(...MON, 12), S, log), 2);
  // woensdag 2 dec gemist: de reeks begint pas op donderdag.
  assert.equal(streak(at(...MON, 12), S, [...log, ...day(1, 6)]), 2);
  // vandaag ook gehaald telt mee.
  assert.equal(streak(at(...MON, 18), S, [...day(3, 6), ...day(4, 6), ...day(7, 6)]), 3);
});

test('weekStart is the Monday of the week', () => {
  assert.equal(dayKey(weekStart(at(2026, 12, 13))), '2026-12-07'); // zondag → maandag
  assert.equal(dayKey(weekStart(at(...MON))), '2026-12-07');
});

test('formatCountdown', () => {
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(59_001), '01:00');
  assert.equal(formatCountdown(42 * 60_000 + 10_000), '42:10');
  assert.equal(formatCountdown(3_600_000 + 61_000), '1:01:01');
});

test('ICS has one weekly event with an alarm per slot', () => {
  const ics = buildICS(S, at(2026, 12, 12, 10)); // zaterdag → eerste dag is maandag 14
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 9);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 9);
  assert.match(ics, /DTSTART:20261214T090000\r\n/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR\r\n/);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(buildICS({ ...S, days: [] }), null);
});

test('every exercise is complete and has a known category', () => {
  const ids = new Set();
  for (const e of EXERCISES) {
    assert.ok(CATEGORIES[e.cat], e.id);
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
    ids.add(e.id);
    assert.ok(e.name && e.cue && e.tip && e.steps.length >= 2, e.id);
    if (e.mode === 'timer') assert.ok(e.secs > 0, e.id);
    else assert.equal(e.mode, 'reps', e.id);
  }
});

test('dosing scales with level and keeps per-side timers even', () => {
  const jacks = EXERCISES.find((e) => e.id === 'jumping-jacks');
  assert.equal(dosed(jacks, 'rustig').reps, 70);
  assert.equal(dosed(jacks, 'pittig').reps, 130);
  const stretch = EXERCISES.find((e) => e.id === 'bankstretch');
  for (const level of ['rustig', 'normaal', 'pittig']) {
    const d = dosed(stretch, level);
    assert.equal(d.secs % 2, 0);
    assert.match(doseLabel(d), /s per kant$/);
  }
  assert.equal(doseLabel(dosed(EXERCISES.find((e) => e.id === 'push-ups'), 'pittig')), 'max');
});

test('suggest balances categories and respects switched-off ones', () => {
  const cats = { hart: true, kracht: true, soepel: true };
  assert.equal(suggest([], [], cats).cat, 'hart');
  const today = [{ t: 1, id: 'jumping-jacks', cat: 'hart' }];
  assert.equal(suggest(today, today, cats).cat, 'kracht');
  assert.equal(suggest(today, today, { ...cats, kracht: false }).cat, 'soepel');
  assert.equal(suggest([], [], cats, 0, 'soepel').cat, 'soepel');
  // "Andere" walks through the category without repeating straight away.
  assert.notEqual(suggest([], [], cats, 0).id, suggest([], [], cats, 1).id);
  // An exercise done before moves to the back of the queue.
  assert.notEqual(suggest([], today, cats).id, 'jumping-jacks');
});
