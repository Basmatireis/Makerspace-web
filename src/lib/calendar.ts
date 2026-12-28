import type { Calendar, CalendarEvent, Machine, OpenDay } from './core/types';
import {
  addDays,
  dayDate,
  dayNumber,
  dayOf,
  daysBetween,
  longDate,
  mondayOf,
  monthName,
  monthOf,
  timeRange,
  timeSpan,
  weekdayIndex,
  weekdayName,
  weekdayShort,
  type Day,
} from './dates';
import { eventStyle } from './color';
import { both, daysOf, timeOn } from './events';
import { missingOn, outageOf } from './machines';
import { areasOf, isMeeting } from './site';
import { inner, join, known, type Text } from './text';

/** What the address of the calendar page chooses. */
export interface CalendarChoice {
  /** Slug of a competency, or empty */
  area: string;
  /** The day whose details are open, or empty */
  day: Day;
  all: boolean;
}

export interface AreaView {
  slug: string;
  icon: string;
  model: string;
  name: Text;
  chosen: boolean;
  /** Why it is not possible although someone is there to help: the machine is down */
  missing?: Text | null;
}

/** An Open Day in the box of its day. */
export interface SlotView {
  /** Only with several on one day */
  time: Text | null;
  areas: AreaView[];
  /** A single competency is written out next to its icon */
  single: Text | null;
  hint: Text | null;
}

export interface DayView {
  day: Day;
  kind: 'open' | 'closed' | 'break';
  past: boolean;
  /** Not on the day of the chosen competency */
  faded: boolean;
  today: boolean;
  holiday: boolean;
  /** First day of a break in this row: names the break */
  breakStart: boolean;
  weekend: boolean;
  /** Saturday or Sunday of a month without anything on that weekday */
  narrow: boolean;
  weekday: Text;
  number: Text;
  time: Text | null;
  note: Text | null;
  slots: SlotView[];
  events: { label: Text; time: Text; style: string }[];
  /** Details can be opened */
  selectable: boolean;
  label: Text;
}

export interface DetailView {
  /** Only with several entries on the day */
  time: Text | null;
  title: Text;
  /** Colour of an event */
  style: string;
  areas: AreaView[];
  place: Text | null;
  text: Text | null;
  link: { path: string; text: Text } | null;
}

export interface WeekView {
  monday: Day;
  /** Last day the row covers; a break of several weeks is one row */
  last: Day;
  month: string;
  /** Set on the first row of a month */
  monthHeading: Text | null;
  name: Text | null;
  range: Text;
  breakName: Text | null;
  /** A break after the last date */
  end: boolean;
  columns: Text[];
  /** Widths of Saturday and Sunday, the same for a whole month */
  style: string;
  days: DayView[];
  /** Nothing is on, not even a holiday */
  empty: boolean;
  /** The open details, and the column they belong to */
  open: { column: number; day: Day; title: Text; time: Text | null; entries: DetailView[] } | null;
}

export interface CalendarView {
  weeks: WeekView[];
  areas: AreaView[];
  chosen: AreaView | null;
  outage: ReturnType<typeof outageOf>;
  /** The machine for the chosen competency does not work today */
  still: boolean;
  /** The answer to "What are your plans?" */
  answer: {
    question: Text;
    day: Day | null;
    date: Text;
    time: Text | null;
    detail: Text | null;
    count: Text | null;
    then: { day: Day; label: Text }[];
  };
  /** The months behind "Show more", null if there are none */
  more: Text | null;
}

export interface CalendarExtras {
  machines?: Machine[];
  /** Short descriptions of events by their public id */
  texts?: Map<string, Text>;
}

const MEETING_COLOR = '#1192e8';

function relative(days: number): Text {
  if (days === 0) return { de: 'Heute', en: 'Today' };
  if (days === 1) return { de: 'Morgen', en: 'Tomorrow' };
  return { de: `In ${days} Tagen`, en: `In ${days} days` };
}

const weekRange = (from: Day, to: Day): Text => {
  const [a, b] = [longDate(from), longDate(to)];
  return monthOf(from) === monthOf(to)
    ? { de: `${dayNumber(from).de} bis ${b.de}`, en: `${dayNumber(from).en} to ${b.en}` }
    : { de: `${a.de} bis ${b.de}`, en: `${a.en} to ${b.en}` };
};

/** A row belongs to the month of its Tuesday. */
const monthOfWeek = (monday: Day) => monthOf(addDays(monday, 1));
const lastOfMonth = (day: Day): Day => addDays(`${monthOf(addDays(`${monthOf(day)}-01`, 31))}-01`, -1);

export function buildCalendar(
  openDays: OpenDay[],
  calendar: Calendar,
  now: Date,
  choice: CalendarChoice,
  { machines = [], texts }: CalendarExtras = {},
): CalendarView {
  const today = dayOf(now);
  const thisWeek = mondayOf(today);
  const isPast = (item: { endsAt: string }) => new Date(item.endsAt) <= now;
  const isOn = (item: OpenDay) => new Date(item.startsAt) <= now && !isPast(item);
  const byDay = Map.groupBy(openDays, (item) => dayOf(item.startsAt));
  const coming = openDays.filter((item) => !isPast(item));
  const events = [...calendar.events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const eventsByDay = new Map<Day, CalendarEvent[]>();
  for (const event of events)
    for (const day of daysOf(event)) eventsByDay.set(day, [...(eventsByDay.get(day) ?? []), event]);

  const areas = new Map<string, AreaView & { order: number }>();
  // Every competency, also those nobody is planned for yet.
  for (const area of [{ competencies: calendar.competencies ?? [] }, ...coming].flatMap(areasOf))
    areas.set(area.slug, { ...area, name: known(area.label), chosen: area.slug === choice.area });
  const allAreas = [...areas.values()].sort((a, b) => a.order - b.order || a.name.de.localeCompare(b.name.de, 'de'));
  const chosen = allAreas.find((area) => area.chosen) ?? null;
  const areasAt = (item: OpenDay): AreaView[] =>
    areasOf(item).flatMap((area) => {
      const found = areas.get(area.slug);
      return found ? { ...found, missing: missingOn(found.name.de, dayOf(item.startsAt), machines, found.model) } : [];
    });
  const fits = (item: OpenDay) => !chosen || areasAt(item).some((area) => area.chosen && !area.missing);
  const breakAt = (day: Day) => calendar.breaks.findLast((item) => day >= item.startsOn && day <= item.endsOn);

  // ---------- The answer
  const matching = coming.filter(fits);
  const next = matching[0];
  const nextDay = next ? dayOf(next.startsAt) : null;
  const running = !!next && isOn(next);
  const planned = chosen ? coming.filter((item) => areasAt(item).some((area) => area.chosen)) : [];
  const pause = breakAt(today);
  const answer: CalendarView['answer'] = {
    question: chosen
      ? !next
        ? chosen.name
        : {
            de: `${chosen.name.de} geht${nextDay === today ? '' : ' am'}`,
            en: `${chosen.name.en ?? chosen.name.de} is on`,
          }
      : running
        ? { de: 'Jetzt offen', en: 'Open now' }
        : { de: 'Nächster Open Day', en: 'Next Open Day' },
    day: nextDay,
    date: !nextDay
      ? chosen
        ? { de: 'Derzeit nicht', en: 'Not right now' }
        : { de: 'Termin folgt', en: 'Date to come' }
      : nextDay === today
        ? { de: 'Heute', en: 'Today' }
        : dayDate(nextDay),
    time: next ? timeRange(next.startsAt, next.endsAt) : null,
    detail: nextDay
      ? nextDay === today
        ? { de: 'Komm einfach vorbei, ohne Anmeldung.', en: 'Just drop by, no sign-up needed.' }
        : relative(daysBetween(today, nextDay))
      : planned.length
        ? null // The note about the machine says why.
        : chosen && coming.length
          ? {
              de: 'Für die nächsten Open Days ist dafür noch keine Betreuung eingeteilt.',
              en: 'Nobody is scheduled to help with this at the next Open Days yet.',
            }
          : pause
            ? join([known(pause.name), { de: 'bis', en: 'until' }, longDate(pause.endsOn)], ' ')
            : {
                de: 'Sobald die nächsten Termine fix sind, stehen sie hier.',
                en: 'The next dates will appear here once they are fixed.',
              },
    count:
      chosen && next
        ? {
            de: `${matching.length} ${matching.length === 1 ? 'Termin' : 'Termine'} bis ${longDate(dayOf(coming.at(-1)!.startsAt)).de}`,
            en: `${matching.length} ${matching.length === 1 ? 'date' : 'dates'} until ${longDate(dayOf(coming.at(-1)!.startsAt)).en}`,
          }
        : null,
    then: matching.slice(1, 4).map((item) => {
      const day = dayOf(item.startsAt);
      const twice = matching.some((other) => other !== item && dayOf(other.startsAt) === day);
      const date = dayDate(day);
      return { day, label: twice ? join([date, timeRange(item.startsAt, item.endsAt)], ', ') : date };
    }),
  };
  const outage =
    chosen &&
    outageOf(
      chosen.name.de,
      planned.map((item) => dayOf(item.startsAt)),
      machines,
      chosen.model,
    );

  // ---------- One day
  const holidays = new Map(calendar.holidays.map((item) => [item.date, item.name]));
  const typeOf = (event: CalendarEvent) =>
    isMeeting(event.title)
      ? {
          label: { de: 'Sitzung', en: 'Meeting' },
          style: eventStyle(MEETING_COLOR),
          text: {
            de: 'Hier planen wir gemeinsam. Neue sind willkommen.',
            en: 'This is where we plan together. New faces are welcome.',
          },
          link: { path: '/mitmachen', text: { de: 'Mehr zur Sitzung', en: 'More about the meeting' } },
        }
      : {
          label: { de: 'Event', en: 'Event' },
          style: eventStyle(event.color),
          text: (event.publicId && texts?.get(event.publicId)) || null,
          link: event.publicId
            ? { path: `/events/${event.publicId}`, text: { de: 'Zum Event', en: 'Go to event' } }
            : null,
        };

  const slotsOf = (items: OpenDay[], faded: boolean): SlotView[] => {
    const several = items.length > 1;
    const all = items.map((item) => ({ item, at: areasAt(item) }));
    // With a chosen competency only the Open Days that fit are of interest, or the reason why none does.
    const possible = all.filter(({ item }) => fits(item));
    const shown = !chosen
      ? all
      : possible.length
        ? possible
        : [all.find(({ at }) => at.some((area) => area.chosen)) ?? all[0]!];
    return shown.map(({ item, at }) => {
      const own = at.find((area) => area.chosen);
      return {
        time: several && !faded ? timeRange(item.startsAt, item.endsAt) : null,
        areas: !chosen ? at : own && !own.missing ? [own] : [],
        single: chosen ? (own && !own.missing ? chosen.name : null) : at.length === 1 ? at[0]!.name : null,
        hint: !at.length
          ? { de: 'Betreuung noch offen', en: 'Support not set yet' }
          : !chosen || (own && !own.missing)
            ? null
            : (own?.missing ?? { de: `ohne ${chosen.name.de}`, en: `no ${inner(chosen.name).en ?? chosen.name.de}` }),
      };
    });
  };

  const dayView = (day: Day): DayView => {
    const items = byDay.get(day) ?? [];
    const own = eventsByDay.get(day) ?? [];
    const pause = breakAt(day);
    const past = day < today || (items.length + own.length > 0 && [...items, ...own].every(isPast));
    const open = items.length > 0 && !past;
    const faded = open && !!chosen && !items.some(fits);
    const holiday = holidays.get(day);
    const breakStart = !!pause && (weekdayIndex(day) === 0 || breakAt(addDays(day, -1)) !== pause);
    const spans = (item: OpenDay): Text => {
      const time = timeSpan(item.startsAt, item.endsAt);
      const at = areasAt(item).filter((area) => !area.missing);
      const start = { de: `, Open Day ${time.de}`, en: `, Open Day ${time.en}` };
      if (!at.length) return start;
      const names = join(
        at.map((area) => area.name),
        ', ',
      );
      return join([start, { de: ', Betreuung vor Ort für ', en: ', on-site support for ' }, names]);
    };
    return {
      day,
      kind: items.length ? 'open' : pause ? 'break' : 'closed',
      past,
      faded,
      today: day === today,
      holiday: !!holiday,
      breakStart,
      weekend: weekdayIndex(day) > 4,
      narrow: false,
      weekday: weekdayShort(day),
      number: dayNumber(day),
      time:
        items.length > 1
          ? { de: `${items.length} Open Days`, en: `${items.length} Open Days` }
          : items[0]
            ? timeRange(items[0].startsAt, items[0].endsAt)
            : null,
      note:
        day === today
          ? items.some(isOn)
            ? { de: 'Jetzt offen', en: 'Open now' }
            : { de: 'Heute', en: 'Today' }
          : items.length
            ? null
            : breakStart
              ? known(pause.name)
              : holiday
                ? known(holiday)
                : null,
      slots: open
        ? slotsOf(items, faded)
        : items.length > 1
          ? items.map((item) => ({ time: timeRange(item.startsAt, item.endsAt), areas: [], single: null, hint: null }))
          : [],
      events: own.map((event) => {
        const { label, style } = typeOf(event);
        return { label, style, time: timeOn(day, event) };
      }),
      selectable: !past && items.length + own.length > 0,
      label: join([
        longDate(day),
        ...items.map(spans),
        ...own.map((event) => join([', ', both(event.title, event.titleEn), ' ', timeOn(day, event)])),
      ]),
    };
  };

  const detailsOf = (day: Day): NonNullable<WeekView['open']> => {
    const items = byDay.get(day) ?? [];
    const own = eventsByDay.get(day) ?? [];
    const several = items.length + own.length > 1;
    const entries: DetailView[] = [
      ...items.map((item): DetailView => {
        const at = areasAt(item);
        return {
          time: several ? timeRange(item.startsAt, item.endsAt) : null,
          title: at.length
            ? { de: 'Betreuung vor Ort', en: 'On-site support' }
            : { de: 'Betreuung noch offen', en: 'Support not set yet' },
          style: '',
          areas: at,
          place: null,
          text: !at.length
            ? {
                de: 'Wer betreut, wird noch eingetragen. Vorbeikommen kannst du trotzdem.',
                en: "We haven't entered the supervisors yet. You can still drop by.",
              }
            : items.length > 1
              ? null
              : { de: 'Komm einfach vorbei, ohne Anmeldung.', en: 'Just drop by, no sign-up needed.' },
          link: null,
        };
      }),
      ...own.map((event): DetailView => {
        const { style, text, link } = typeOf(event);
        return {
          time: several ? timeOn(day, event) : null,
          title: both(event.title, event.titleEn),
          style,
          areas: [],
          place: event.location ? both(event.location, event.locationEn) : null,
          text,
          link,
        };
      }),
    ];
    const only = items[0] ? timeRange(items[0].startsAt, items[0].endsAt) : own[0] ? timeOn(day, own[0]) : null;
    return { column: weekdayIndex(day), day, title: dayDate(day), time: several ? null : only, entries };
  };

  // ---------- Rows: from this week to the end of the month with the last date
  const busy = [...byDay.keys(), ...eventsByDay.keys()];
  const end = lastOfMonth([today, ...busy].reduce((a, b) => (a > b ? a : b)));
  const row = (monday: Day, last: Day, breakName: Text | null): WeekView => ({
    monday,
    last,
    month: monthOfWeek(monday),
    monthHeading: null,
    name: null,
    range: weekRange(monday, last),
    breakName,
    end: false,
    columns: [],
    style: '',
    days: [],
    empty: false,
    open: null,
  });
  const weeks: WeekView[] = [];
  let lastBreak: Calendar['breaks'][number] | undefined;
  for (let monday = thisWeek; monday <= end; monday = addDays(monday, 7)) {
    const sunday = addDays(monday, 6);
    const pause = breakAt(monday);
    // A week inside a break is only the name of the break, if nothing else is on.
    if (pause && pause === breakAt(sunday) && !busy.some((day) => day >= monday && day <= sunday)) {
      if (lastBreak === pause) weeks.at(-1)!.last = sunday;
      else weeks.push(row(monday, sunday, known(pause.name)));
      lastBreak = pause;
      continue;
    }
    lastBreak = undefined;
    const week = row(monday, sunday, null);
    week.days = [0, 1, 2, 3, 4, 5, 6].map((column) => dayView(addDays(monday, column)));
    week.empty = !week.days.some((day) => day.kind !== 'closed' || day.events.length || day.holiday);
    if (week.days.some((day) => day.day === choice.day && day.selectable)) week.open = detailsOf(choice.day);
    weeks.push(week);
  }
  // Breaks that go on or begin right after that belong to the answer "when again?".
  let until = weeks.at(-1)!.last;
  for (const pause of [...calendar.breaks].sort((a, b) => a.startsOn.localeCompare(b.startsOn))) {
    if (pause.endsOn <= until || pause.startsOn > addDays(until, 14)) continue;
    const previous = weeks.at(-1)!;
    until = pause.endsOn;
    if (lastBreak === pause) previous.last = until;
    else weeks.push({ ...row(pause.startsOn, until, known(pause.name)), month: previous.month, end: true });
    lastBreak = undefined;
  }

  // At first the list ends with the month two weeks after the next fitting date.
  const limit = [monthOf(addDays(nextDay ?? today, 14)), choice.day && monthOfWeek(mondayOf(choice.day))]
    .sort()
    .at(-1)!;
  const rest = [...new Set(weeks.map((week) => week.month).filter((month) => month > limit))];
  const visible = choice.all ? weeks : weeks.filter((week) => week.month <= limit && (!week.end || !rest.length));
  for (const [month, rows] of Map.groupBy(visible, (week) => week.month)) {
    // Saturday and Sunday are narrow in a month without anything on them.
    const wide = [5, 6].map((column) =>
      rows.some((week) => week.days[column]?.kind === 'open' || week.days[column]?.events.length),
    );
    const narrow = (column: number) => column > 4 && !wide[column - 5];
    const width = (column: number) => (narrow(column) ? 'var(--we)' : 'minmax(0,1fr)');
    for (const week of rows) {
      week.style = `--sa:${width(5)};--so:${width(6)}`;
      week.range = weekRange(week.monday, week.last);
      week.days.forEach((day, column) => (day.narrow = narrow(column)));
      if (week.monday === thisWeek) week.name = { de: 'Diese Woche', en: 'This week' };
      else if (week.monday === addDays(thisWeek, 7) && week.last === addDays(week.monday, 6))
        week.name = { de: 'Nächste Woche', en: 'Next week' };
    }
    rows[0]!.monthHeading = monthName(`${month}-01`);
    rows[0]!.columns = [0, 1, 2, 3, 4, 5, 6].map((column) =>
      narrow(column) ? weekdayShort(addDays(thisWeek, column)) : weekdayName(column),
    );
  }
  const [firstMore, lastMore] = [rest[0], rest.at(-1)].map((month) => (month ? monthName(`${month}-01`) : null));
  return {
    weeks: visible,
    areas: allAreas,
    chosen,
    outage,
    still: !!chosen && !!missingOn(chosen.name.de, today, machines, chosen.model),
    answer,
    more: !firstMore ? null : rest.length > 1 ? join([firstMore, { de: 'bis', en: 'to' }, lastMore!], ' ') : firstMore,
  };
}
