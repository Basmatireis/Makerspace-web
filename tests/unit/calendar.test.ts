import { describe, expect, it } from 'vitest';
import { buildCalendar, type CalendarView } from '../../src/lib/calendar';
import type { Calendar, Machine, OpenDay } from '../../src/lib/core/types';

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
const choice = { area: '', day: '', all: false };
const machine = (values: Partial<Machine>): Machine => ({
  name: 'Muse A3',
  device: 'muse-a3',
  state: 'unknown',
  progressPercent: null,
  remainingMinutes: null,
  ...values,
});
const dayOf = (view: CalendarView, day: string) =>
  view.weeks.flatMap((week) => week.days).find((item) => item.day === day)!;

describe('buildCalendar', () => {
  it('starts with this week and shows all seven days', () => {
    const [week] = buildCalendar(openDays, calendar, now, choice).weeks;
    expect(week!.monday).toBe('2026-12-21');
    expect(week!.days).toHaveLength(7);
    expect(week!.name?.de).toBe('Diese Woche');
  });
  it('gives Saturday and Sunday their full width only in months with something on them', () => {
    const view = buildCalendar([...openDays, openDay('2027-03-13')], calendar, now, { ...choice, all: true });
    const style = (month: string) => view.weeks.find((week) => week.month === month)!.style;
    expect(style('2027-01')).toBe('--sa:var(--we);--so:var(--we)');
    expect(style('2027-03')).toBe('--sa:minmax(0,1fr);--so:var(--we)');
  });
  it('answers with the next Open Day, or the next one for an area', () => {
    expect(buildCalendar(openDays, calendar, now, choice).answer.day).toBe('2027-01-07');
    const view = buildCalendar(openDays, calendar, now, { ...choice, area: 'sticken' });
    expect(view.answer.day).toBe('2027-01-12');
    expect(view.chosen?.name.en).toBe('Embroidery');
  });
  it('shows several Open Days on one day', () => {
    const day = '2027-01-12';
    const early = { startsAt: `${day}T08:00:00Z`, endsAt: `${day}T11:00:00Z` };
    const two = [openDays[1]!, { ...openDay(day, 'Lasern'), ...early, id: 'early' }, openDays[2]!];
    const view = buildCalendar(two, calendar, now, { ...choice, day });
    expect(dayOf(view, day).time?.de).toBe('2 Open Days');
    expect(dayOf(view, day).slots.map((slot) => slot.time?.de)).toEqual(['9–12 Uhr', '16–19 Uhr']);
    const open = view.weeks.find((week) => week.open)!.open!;
    expect(open.time).toBeNull();
    expect(open.entries.map((entry) => entry.time?.de)).toEqual(['9–12 Uhr', '16–19 Uhr']);
    const laser = buildCalendar(two, calendar, now, { ...choice, area: 'lasern' });
    expect(dayOf(laser, day).slots.map((slot) => slot.single?.de)).toEqual(['Lasern']);
    expect(laser.answer.then.map((item) => item.label.de)).toEqual(['Di 12. Jänner']);
  });
  it('shows a break of a whole week as one row, and names it on its first day', () => {
    const view = buildCalendar(openDays, calendar, now, choice);
    expect(view.weeks.find((week) => week.monday === '2026-12-28')?.breakName?.de).toBe('Weihnachtspause');
    expect(dayOf(view, '2026-12-24').note?.de).toBe('Weihnachtspause');
    expect(dayOf(view, '2026-12-25').note).toBeNull();
    expect(dayOf(view, '2027-01-06')).toMatchObject({ holiday: true, note: { de: 'Heilige Drei Könige' } });
  });
  it('ends with the breaks after the last date', () => {
    const breaks = [
      ...calendar.breaks,
      { name: 'Pause A', startsOn: '2027-04-05', endsOn: '2027-04-18' },
      { name: 'Pause B', startsOn: '2027-04-19', endsOn: '2027-04-25' },
      { name: 'Sommerferien', startsOn: '2027-07-01', endsOn: '2027-09-30' },
    ];
    const view = buildCalendar(openDays, { ...calendar, breaks }, now, { ...choice, all: true });
    expect(view.weeks.slice(-2).map((week) => [week.end, week.breakName?.de, week.range.de])).toEqual([
      [true, 'Pause A', '5. bis 18. April'],
      [true, 'Pause B', '19. bis 25. April'],
    ]);
  });
  it('hides later months behind a button that names them', () => {
    expect(buildCalendar(openDays, calendar, now, choice).more?.de).toBe('Februar bis März');
    expect(buildCalendar(openDays.slice(0, 3), calendar, now, choice).more).toBeNull();
  });
  it('opens the details of a day, also of one further away', () => {
    const view = buildCalendar(openDays, calendar, now, { ...choice, day: '2027-03-02' });
    expect(view.weeks.find((week) => week.open)?.open?.day).toBe('2027-03-02');
  });
  it('shows events and meetings on their day', () => {
    const publicId = 'e'.repeat(43);
    const workshop = {
      publicId,
      title: 'Workshop',
      color: '#9f1853',
      startsAt: '2027-01-15T15:30:00Z',
      endsAt: '2027-01-16T18:00:00Z',
      location: 'Makerspace',
    };
    const texts = new Map([[publicId, { de: 'Kurz gesagt' }]]);
    const events = [...calendar.events, workshop];
    const view = buildCalendar(openDays, { ...calendar, events }, now, { ...choice, day: '2027-01-15' }, { texts });
    expect(dayOf(view, '2027-01-14').events[0]!.label.de).toBe('Sitzung');
    expect(dayOf(view, '2027-01-15').events[0]).toMatchObject({ label: { de: 'Event' }, time: { de: 'ab 16:30 Uhr' } });
    expect(dayOf(view, '2027-01-16').events[0]!.time.de).toBe('bis 19 Uhr');
    expect(view.weeks.find((week) => week.open)!.open!.entries[0]).toMatchObject({
      text: { de: 'Kurz gesagt' },
      link: { path: `/events/${publicId}` },
    });
  });
  it('leaves out days on which the only machine does not work', () => {
    const laser = { ...choice, area: 'lasern' };
    const broken = machine({ status: 'out_of_order', availableFrom: '2027-01-20' });
    const view = buildCalendar(openDays, calendar, now, laser, { machines: [broken] });
    expect(view.answer.day).toBe('2027-03-02');
    expect(view.still).toBe(true);
    expect(view.outage).toMatchObject({
      title: { de: 'Lasercutter außer Betrieb' },
      detail: { de: 'Wieder ab etwa 20. Jänner' },
    });
    expect(dayOf(view, '2027-01-07')).toMatchObject({ faded: true, slots: [{ hint: { de: 'Gerät außer Betrieb' } }] });
    const second = buildCalendar(openDays, calendar, now, laser, {
      machines: [broken, machine({ status: 'available' })],
    });
    expect(second.answer.day).toBe('2027-01-07');
    expect(second.outage?.detail?.de).toBe('Andere Geräte dafür gehen weiterhin.');
    const limited = buildCalendar(openDays, calendar, now, laser, {
      machines: [machine({ status: 'available', limited: true })],
    });
    expect(limited).toMatchObject({ answer: { day: '2027-01-07' }, still: false });
    expect(limited.outage?.title.de).toBe('Lasercutter eingeschränkt');
    const never = buildCalendar(openDays, calendar, now, laser, { machines: [machine({ status: 'maintenance' })] });
    expect(never.answer).toMatchObject({ date: { de: 'Derzeit nicht' }, detail: null });
  });
  it('offers every competency, also one nobody is planned for', () => {
    const all = { ...calendar, competencies: [{ id: '9', label: 'Siebdruck' }, ...openDays[1]!.competencies] };
    const view = buildCalendar(openDays, all, now, { ...choice, area: 'siebdruck' });
    expect(view.areas.map((area) => area.name.de)).toEqual(['Lasern', 'Sticken', 'Siebdruck']);
    expect(view.answer).toMatchObject({
      question: { de: 'Siebdruck' },
      date: { de: 'Derzeit nicht' },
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
