import { describe, expect, it } from 'vitest';
import { buildCalendar } from '../../src/lib/calendar';
import type { Calendar, OpenDay } from '../../src/lib/core/types';

const openDay = (day: string, ...labels: string[]): OpenDay => {
  const slot = { startsAt: `${day}T15:00:00Z`, endsAt: `${day}T18:00:00Z` };
  const competencies = labels.map((label) => ({ id: label, label }));
  return { id: day, ...slot, timeslots: [slot], status: 'scheduled', competencies };
};
const openDays = [
  openDay('2026-12-22'),
  openDay('2027-01-07', 'Lasern'),
  openDay('2027-01-12', 'Sticken'),
  openDay('2027-03-02', 'Lasern'),
];
const calendar: Calendar = {
  breaks: [{ name: 'Weihnachtspause', startsOn: '2026-12-24', endsOn: '2027-01-06' }],
  holidays: [{ date: '2027-01-06', name: 'Heilige Drei Könige' }],
  events: [
    { title: 'Sitzung', startsAt: '2027-01-14T18:00:00Z', endsAt: '2027-01-14T19:00:00Z', location: 'Makerspace' },
  ],
};
const now = new Date('2026-12-23T12:00:00Z');
const choice = { area: '', day: '', past: false, all: false };

describe('buildCalendar', () => {
  it('has a column for every weekday with Open Days', () => {
    expect(buildCalendar(openDays, calendar, now, choice).columns.map((item) => item.de)).toEqual([
      'Dienstag',
      'Donnerstag',
    ]);
  });
  it('answers with the next Open Day, or the next one for an area', () => {
    expect(buildCalendar(openDays, calendar, now, choice).answer.day).toBe('2027-01-07');
    const view = buildCalendar(openDays, calendar, now, { ...choice, area: 'sticken' });
    expect(view.answer.day).toBe('2027-01-12');
    expect(view.chosen?.name.en).toBe('Embroidery');
  });
  it('shows a break of a whole week as one row', () => {
    const view = buildCalendar(openDays, calendar, now, choice);
    expect(view.weeks.find((week) => week.monday === '2026-12-28')?.breakName?.de).toBe('Weihnachtspause');
  });
  it('opens the details of a day, also of one further away', () => {
    const view = buildCalendar(openDays, calendar, now, { ...choice, day: '2027-03-02' });
    expect(view.weeks.find((week) => week.open)?.open?.day).toBe('2027-03-02');
  });
  it('lists public events below their week', () => {
    const view = buildCalendar(openDays, calendar, now, choice);
    expect(view.weeks.flatMap((week) => week.extras).map((extra) => extra.title.de)).toEqual(['Sitzung']);
  });
  it('offers every competency, also one nobody is planned for', () => {
    const all = { ...calendar, competencies: [{ id: '9', label: 'Siebdruck' }, ...openDays[1]!.competencies] };
    const view = buildCalendar(openDays, all, now, { ...choice, area: 'siebdruck' });
    expect(view.areas.map((area) => area.name.de)).toEqual(['Lasern', 'Sticken', 'Siebdruck']);
    expect(view.answer).toMatchObject({
      question: { de: 'Siebdruck' },
      date: { de: 'Termin folgt' },
      day: null,
      count: null,
    });
    expect(buildCalendar([], all, now, choice).areas).toHaveLength(2);
  });
  it('works without any Open Day', () => {
    const view = buildCalendar([], { breaks: [], holidays: [], events: [] }, now, choice);
    expect(view.answer).toMatchObject({ day: null, date: { de: 'Termin folgt' } });
  });
});
