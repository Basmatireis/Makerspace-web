import type { Calendar, OpenDay } from './core/types';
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
  monthShort,
  timeRange,
  timeSpan,
  weekdayIndex,
  weekdayName,
  weekdayShort,
  type Day,
} from './dates';
import { areasOf } from './site';
import { inner, join, known, type Text } from './text';

/** What the address of the calendar page chooses. */
export interface CalendarChoice {
  /** Slug of a competency, or empty */
  area: string;
  /** The day whose details are open, or empty */
  day: Day;
  past: boolean;
  all: boolean;
}

export interface AreaView {
  slug: string;
  icon: string;
  model: string;
  name: Text;
  chosen: boolean;
}

export interface DayView {
  day: Day;
  kind: 'open' | 'closed' | 'break';
  past: boolean;
  faded: boolean;
  weekday: Text;
  number: Text;
  time: Text | null;
  note: Text | null;
  areas: AreaView[];
  /** A single competency is written out next to its icon */
  single: Text | null;
  hint: Text | null;
  /** Details can be opened */
  selectable: boolean;
  label: Text;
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
  days: DayView[];
  /** The open details, and the column they belong to */
  open: { column: number; day: Day; title: Text; time: Text; areas: AreaView[] } | null;
  extras: { day: Text; title: Text; detail: Text }[];
}

export interface CalendarView {
  columns: Text[];
  weeks: WeekView[];
  months: { month: string; name: Text; short: Text; hidden: boolean }[];
  areas: AreaView[];
  chosen: AreaView | null;
  /** The answer to "What are your plans?" */
  answer: {
    question: Text;
    day: Day | null;
    date: Text;
    time: Text | null;
    detail: Text;
    count: Text | null;
    then: { day: Day; label: Text }[];
  };
  hasPast: boolean;
  hasMore: boolean;
}

const PAST_WEEKS = 4;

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

export function buildCalendar(
  openDays: OpenDay[],
  calendar: Calendar,
  now: Date,
  choice: CalendarChoice,
): CalendarView {
  const today = dayOf(now);
  const thisWeek = mondayOf(today);
  const isPast = (item: OpenDay) => new Date(item.endsAt) <= now;
  const byDay = new Map(openDays.map((item) => [dayOf(item.startsAt), item]));
  const coming = openDays.filter((item) => !isPast(item));

  const areas = new Map<string, AreaView & { order: number }>();
  // Every competency, also those nobody is planned for yet.
  for (const area of [{ competencies: calendar.competencies ?? [] }, ...coming].flatMap(areasOf))
    areas.set(area.slug, { ...area, name: known(area.label), chosen: area.slug === choice.area });
  const allAreas = [...areas.values()].sort((a, b) => a.order - b.order || a.name.de.localeCompare(b.name.de, 'de'));
  const chosen = allAreas.find((area) => area.chosen) ?? null;
  const areasAt = (item: OpenDay): AreaView[] => areasOf(item).flatMap((area) => areas.get(area.slug) ?? []);
  const fits = (item: OpenDay) => !chosen || areasAt(item).some((area) => area.chosen);

  const matching = coming.filter(fits);
  const next = matching[0];
  const nextDay = next ? dayOf(next.startsAt) : null;
  const running = !!next && new Date(next.startsAt) <= now;
  const lastDay = coming.length ? dayOf(coming.at(-1)!.startsAt) : today;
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
      ? { de: 'Termin folgt', en: 'Date to come' }
      : nextDay === today
        ? { de: 'Heute', en: 'Today' }
        : dayDate(nextDay),
    time: next ? timeRange(next.startsAt, next.endsAt) : null,
    detail:
      chosen && !next
        ? {
            de: 'Für die nächsten Open Days ist dafür noch keine Betreuung eingeteilt.',
            en: 'Nobody is scheduled to help with this at the next Open Days yet.',
          }
        : !nextDay || nextDay === today
          ? nextDay
            ? { de: 'Komm einfach vorbei, ohne Anmeldung.', en: 'Just drop by, no sign-up needed.' }
            : {
                de: 'Sobald die nächsten Termine fix sind, stehen sie hier.',
                en: 'The next dates will appear here once they are fixed.',
              }
          : relative(daysBetween(today, nextDay)),
    count:
      chosen && next
        ? {
            de: `${matching.length} ${matching.length === 1 ? 'Termin' : 'Termine'} bis ${longDate(lastDay).de}`,
            en: `${matching.length} ${matching.length === 1 ? 'date' : 'dates'} until ${longDate(lastDay).en}`,
          }
        : null,
    then: matching.slice(1, 4).map((item) => ({ day: dayOf(item.startsAt), label: dayDate(dayOf(item.startsAt)) })),
  };

  const breakAt = (day: Day) => calendar.breaks.find((item) => day >= item.startsOn && day <= item.endsOn);
  const holidays = new Map(calendar.holidays.map((item) => [item.date, item.name]));
  // One column for every weekday that has Open Days.
  const columns = [
    ...new Set([...byDay.keys()].filter((day) => day >= addDays(thisWeek, -60)).map(weekdayIndex)),
  ].sort();
  if (!columns.length) columns.push(1, 2, 3);

  const dayView = (day: Day): DayView => {
    const item = byDay.get(day);
    const pause = breakAt(day);
    const past = item ? isPast(item) : day < today;
    const selectable = !!item && !past;
    const at = item && !past ? areasAt(item) : [];
    const matches = !chosen || at.some((area) => area.chosen);
    const holiday = holidays.get(day);
    return {
      day,
      kind: item ? 'open' : pause ? 'break' : 'closed',
      past,
      faded: selectable && !matches,
      weekday: weekdayShort(day),
      number: dayNumber(day),
      time: item ? timeRange(item.startsAt, item.endsAt) : null,
      note:
        day === today
          ? item && new Date(item.startsAt) <= now && !past
            ? { de: 'Jetzt offen', en: 'Open now' }
            : { de: 'Heute', en: 'Today' }
          : item
            ? null
            : holiday
              ? known(holiday)
              : pause
                ? { de: 'Geschlossen', en: 'Closed' }
                : { de: 'Kein Open Day', en: 'No Open Day' },
      areas: chosen ? at.filter((area) => area.chosen) : at,
      single: chosen && at.some((area) => area.chosen) ? chosen.name : !chosen && at.length === 1 ? at[0]!.name : null,
      hint: !selectable
        ? null
        : !at.length
          ? { de: 'Betreuung noch offen', en: 'Support not set yet' }
          : matches
            ? null
            : { de: `ohne ${chosen!.name.de}`, en: `no ${inner(chosen!.name).en ?? chosen!.name.de}` },
      selectable,
      label: item
        ? join([
            longDate(day),
            {
              de: `, Open Day ${timeSpan(item.startsAt, item.endsAt).de}`,
              en: `, Open Day ${timeSpan(item.startsAt, item.endsAt).en}`,
            },
            ...(at.length
              ? [
                  { de: ', Betreuung vor Ort für ', en: ', on-site support for ' },
                  join(
                    at.map((area) => area.name),
                    ', ',
                  ),
                ]
              : []),
          ])
        : longDate(day),
    };
  };

  const extrasIn = (from: Day, to: Day) =>
    calendar.events
      .filter((event) => dayOf(event.startsAt) >= from && dayOf(event.startsAt) <= to)
      .map((event) => ({
        day: dayDate(dayOf(event.startsAt)),
        title: known(event.title),
        detail: join([timeRange(event.startsAt, event.endsAt), ...(event.location ? [event.location] : [])], ', '),
      }));

  const known_ = [...byDay.keys(), today];
  const eventDays = calendar.events.map((event) => dayOf(event.startsAt));
  const first = mondayOf([...known_, ...eventDays].reduce((a, b) => (a < b ? a : b)));
  const start = first < addDays(thisWeek, -7 * PAST_WEEKS) ? addDays(thisWeek, -7 * PAST_WEEKS) : first;
  let end = [...known_, ...eventDays].reduce((a, b) => (a > b ? a : b));
  // A break that follows the last date belongs to the answer "when again?".
  const trailing = calendar.breaks.find((item) => item.startsOn <= addDays(end, 10) && item.endsOn > end);
  if (trailing) end = trailing.startsOn > end ? trailing.startsOn : end;

  const weeks: WeekView[] = [];
  for (let monday = start; monday <= end; monday = addDays(monday, 7)) {
    const sunday = addDays(monday, 6);
    const pause = breakAt(monday);
    const base = { monday, last: sunday, month: monthOf(addDays(monday, columns[0]!)), monthHeading: null, name: null };
    // A week without Open Days inside a break is only the name of the break.
    if (pause && pause === breakAt(sunday) && !columns.some((column) => byDay.has(addDays(monday, column)))) {
      const previous = weeks.at(-1);
      if (previous?.breakName?.de === pause.name) {
        previous.last = sunday;
        previous.extras.push(...extrasIn(monday, sunday));
      } else {
        const range = weekRange(monday, sunday);
        weeks.push({
          ...base,
          range,
          breakName: known(pause.name),
          days: [],
          open: null,
          extras: extrasIn(monday, sunday),
        });
      }
      continue;
    }
    const days = columns.map((column) => dayView(addDays(monday, column)));
    const column = days.findIndex((day) => day.day === choice.day && day.selectable);
    const item = column < 0 ? null : byDay.get(choice.day)!;
    weeks.push({
      ...base,
      range: weekRange(monday, sunday),
      breakName: null,
      days,
      open: item && {
        column,
        day: choice.day,
        title: dayDate(choice.day),
        time: timeRange(item.startsAt, item.endsAt),
        areas: areasAt(item),
      },
      extras: extrasIn(monday, sunday),
    });
  }

  // At first the list ends with the month two weeks after the next fitting date.
  const limit = [monthOf(addDays(nextDay ?? today, 14)), choice.day && monthOf(choice.day)].sort().at(-1)!;
  const upcoming = weeks.filter((week) => week.last >= thisWeek);
  const visible = weeks.filter((week) => (choice.past || week.last >= thisWeek) && (choice.all || week.month <= limit));
  let month = '';
  for (const week of visible) {
    week.range = weekRange(week.monday, week.last);
    week.monthHeading = week.month === month ? null : monthName(`${week.month}-01`);
    month = week.month;
    if (week.monday === thisWeek) week.name = { de: 'Diese Woche', en: 'This week' };
    else if (week.monday === addDays(thisWeek, 7) && week.last === addDays(week.monday, 6))
      week.name = { de: 'Nächste Woche', en: 'Next week' };
  }
  return {
    columns: columns.map(weekdayName),
    weeks: visible,
    months: [...new Set(upcoming.map((week) => week.month))].map((value) => ({
      month: value,
      name: monthName(`${value}-01`),
      short: monthShort(`${value}-01`),
      hidden: !choice.all && value > limit,
    })),
    areas: allAreas,
    chosen,
    answer,
    hasPast: weeks.some((week) => week.last < thisWeek),
    hasMore: upcoming.some((week) => week.month > limit),
  };
}
