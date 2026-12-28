// How events from Core are shown: overview, start page, event page and calendar.
import type { CalendarEvent, EventStatus, EventSummary, PublicEvent } from './core/types';
import { addDays, dayDate, dayOf, longDate, timeOf, timeRange, type Day } from './dates';
import { isMeeting, modelFor } from './site';
import { pick, slugify, type Text } from './text';

/** German text with an optional English version, as single fields in Core. */
export const both = (de: string, en?: string | null): Text => ({ de, en: en || null });

/** The days an event is on. One that ends in the night still belongs to the evening before. */
export function daysOf({ startsAt, endsAt }: Pick<CalendarEvent, 'startsAt' | 'endsAt'>): Day[] {
  const first = dayOf(startsAt);
  const last = dayOf(new Date(new Date(endsAt).getTime() - 1));
  const night = last === addDays(first, 1) && timeOf(endsAt).padStart(5, '0') <= '06:00';
  const days = [first];
  if (!night) while (days.at(-1)! < last && days.length < 60) days.push(addDays(days.at(-1)!, 1));
  return days;
}

/** The time of an event on one of its days. */
export function timeOn(day: Day, { startsAt, endsAt }: Pick<CalendarEvent, 'startsAt' | 'endsAt'>): Text {
  const days = daysOf({ startsAt, endsAt });
  if (days.length === 1) return timeRange(startsAt, endsAt);
  const short = (instant: string) => timeOf(instant).replace(':00', '');
  if (day === days[0]) return { de: `ab ${short(startsAt)} Uhr`, en: `from ${timeOf(startsAt)}` };
  if (day === days.at(-1)) return { de: `bis ${short(endsAt)} Uhr`, en: `until ${timeOf(endsAt)}` };
  return { de: 'Ganzer Tag', en: 'All day' };
}

export function whenOf(event: Pick<CalendarEvent, 'startsAt' | 'endsAt'>): { date: Text; time: Text } {
  const days = daysOf(event);
  const [first, last] = [days[0]!, days.at(-1)!];
  if (first === last) return { date: dayDate(first), time: timeRange(event.startsAt, event.endsAt) };
  return {
    date: { de: `${dayDate(first).de} bis ${longDate(last).de}`, en: `${dayDate(first).en} to ${longDate(last).en}` },
    time: timeOn(first, event),
  };
}

// The drawings that can be chosen in Core (EventDrawing in its api/openapi.yaml) and what they are called here.
export const DRAWINGS: Record<string, string> = {
  filament_printer: 'x1c',
  filament_printer_large: 'h2d',
  filament_printer_single: 'core',
  filament_printer_open: 'drucker',
  uv_printer: 'uv',
  sublimation_printer: 'subli',
  laser_cutter: 'muse',
  laser_cutter_open: 'laser',
  vinyl_cutter: 'folie',
  embroidery_machine: 'pr1055x',
  embroidery_machine_small: 'sticken',
  screen_printing_press: 'sieb',
  cnc_mill: 'minimill',
  cnc_mill_open: 'fraese',
  lathe: 'drehbank',
  drill_press: 'bohrmaschine',
  cordless_drill: 'bohrer',
  electronics_bench: 'werkbank',
  multimeter: 'messgeraet',
  bicycle: 'fahrrad',
  bicycle_stand: 'montage',
  object_scanner: 'einscan',
  object_scanner_panel: 'scanner',
};

// Without a chosen drawing the title decides: a machine that fits it, otherwise always the same one.
const OTHERS = ['x1c', 'muse', 'minimill', 'uv', 'drehbank', 'h2d', 'folie', 'subli', 'core'];
/** A number for a text, below the limit and always the same. */
export const pickFor = (text: string, limit: number) =>
  [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) % limit;

/** The machine a title is about, or null if it names none. */
export function modelInTitle(title: string): string | null {
  const slug = slugify(title);
  if (/repair|reparier/.test(slug)) return 'messgeraet';
  if (/fahrrad|bike/.test(slug)) return 'fahrrad';
  const found = modelFor(slug);
  return found !== 'werkbank' || /loet|elektronik|solder|electronic/.test(slug) ? found : null;
}
export const modelOf = (title: string, id: string, drawing?: string | null): string =>
  (drawing && DRAWINGS[drawing]) || (modelInTitle(title) ?? OTHERS[pickFor(id, OTHERS.length)]!);

export const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

/** The beginning of a description, for a card. */
export function shorten(text: string, length = 140): string {
  const first = paragraphs(text)[0]?.replace(/\s+/g, ' ') ?? '';
  if (first.length <= length) return first;
  const sentences = first.slice(0, length + 1).match(/^.*[.!?](?=\s)/)?.[0];
  if (sentences && sentences.length > length / 3) return sentences;
  return first.slice(0, length).replace(/[\s,;:]+\S*$/, '') + ' …';
}
export const shortText = (text: Text | null): Text | null =>
  text && { de: shorten(text.de), en: text.en ? shorten(text.en) : null };

export const placesText = (free: number): Text =>
  free < 1
    ? { de: 'Ausgebucht', en: 'Fully booked' }
    : free === 1
      ? { de: '1 Platz frei', en: '1 place left' }
      : { de: `${free} Plätze frei`, en: `${free} places left` };

const MEMBERS: Text = { de: 'Nur für Mitglieder', en: 'Members only' };
const NOT_OPEN: Text = { de: 'Noch nicht offen', en: 'Not open yet' };

export interface EventCard {
  id: string;
  title: Text;
  short: Text | null;
  date: Text;
  time: Text;
  color: string;
  model: string;
  /** Address of the image that is shown in place of the drawing */
  image: string | null;
  status: Text;
}
export function cardOf(event: EventSummary): EventCard {
  const { registration } = event;
  const status: Text =
    event.status === 'cancelled'
      ? { de: 'Abgesagt', en: 'Cancelled' }
      : !registration
        ? { de: 'Einfach vorbeikommen', en: 'Just drop by' }
        : {
            open:
              registration.freePlaces === null
                ? { de: 'Mit Anmeldung', en: 'Registration needed' }
                : placesText(registration.freePlaces),
            full: placesText(0),
            members_only: MEMBERS,
            closed: { de: 'Anmeldung nicht offen', en: 'Registration not open' },
          }[registration.state];
  return {
    id: event.publicId,
    title: event.title,
    short: shortText(event.description),
    ...whenOf(event),
    color: event.color,
    model: modelOf(event.title.de, event.publicId, event.drawing),
    image: event.hasBanner ? `/events/${event.publicId}/banner?place=overview` : null,
    status,
  };
}

/** Days an event stays in the overview after it is over: about six months. Its own page stays. */
const PAST_DAYS = 183;
export const recentlyOver = <T extends Pick<EventSummary, 'endsAt'>>(events: T[], now: Date): T[] => {
  const since = addDays(dayOf(now), -PAST_DAYS);
  return events.filter((event) => dayOf(event.endsAt) >= since);
};

/** The team meeting that is on or comes next. */
export const nextMeeting = (events: CalendarEvent[], now: Date): CalendarEvent | undefined =>
  events
    .filter((event) => isMeeting(event.title) && new Date(event.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

/** A place a visitor can take: as a guest or as a helper. */
export interface Place {
  id: string;
  /** Set for helpers */
  shiftId: string | null;
  title: Text;
  /** What a helper does in the shift; the title without the shift */
  name: Text;
  status: Text | null;
  /** Can be taken on this website */
  free: boolean;
  anonymous: boolean;
}
export interface ProgrammeEntry {
  time: Text;
  title: Text;
  text: Text | null;
  location: Text | null;
  place: Place | null;
}
export interface EventView {
  title: Text;
  location: Text | null;
  text: Text | null;
  when: { date: Text; time: Text } | null;
  day: Day | null;
  /** Over or cancelled: nobody can sign up any more */
  over: boolean;
  cancelled: boolean;
  headline: Text;
  detail: Text | null;
  whole: Place | null;
  programme: ProgrammeEntry[];
  help: { time: Text; title: Text; text: Text | null; places: Place[] }[];
}

const isOver = (status: EventStatus, endsAt: string | null, now: Date) =>
  status === 'completed' || (!!endsAt && new Date(endsAt) <= now);

export function viewEvent(event: PublicEvent, now: Date): EventView {
  const title = both(event.title, event.titleEn);
  const times = event.sessions.length ? event.sessions : event.shifts;
  const startsAt = times.map((item) => item.startsAt).sort()[0] ?? null;
  const endsAt =
    times
      .map((item) => item.endsAt)
      .sort()
      .at(-1) ?? null;
  const cancelled = event.status === 'cancelled';
  const over = cancelled || isOver(event.status, endsAt, now);
  const several = !!startsAt && !!endsAt && daysOf({ startsAt, endsAt }).length > 1;
  const timeText = (item: { startsAt: string; endsAt: string }): Text => {
    const time = timeRange(item.startsAt, item.endsAt);
    const date = dayDate(dayOf(item.startsAt));
    return several ? { de: `${date.de}, ${time.de}`, en: `${date.en}, ${time.en}` } : time;
  };
  const passed = (item: { endsAt: string }) => over || new Date(item.endsAt) <= now;

  const visit = (find: (item: PublicEvent['attendance'][number]) => boolean, name: Text): Place | null => {
    const item = event.attendance.find(find);
    if (!item) return null;
    const full = item.freePlaces !== null && item.freePlaces < 1;
    const allowed = item.publicSignup !== 'none';
    return {
      id: item.id,
      shiftId: null,
      title: name,
      name,
      status: full
        ? placesText(0)
        : !allowed
          ? MEMBERS
          : !item.open
            ? NOT_OPEN
            : item.freePlaces === null
              ? null
              : placesText(item.freePlaces),
      free: !full && allowed && item.open,
      anonymous: item.publicSignup === 'anonymous',
    };
  };

  const programme = [
    ...event.sessions.map((item) => {
      const name = both(item.name, item.nameEn);
      return {
        startsAt: item.startsAt,
        time: timeText(item),
        title: name,
        text: item.description ? both(item.description, item.descriptionEn) : null,
        location: item.location && item.location !== event.location ? both(item.location, item.locationEn) : null,
        place: passed(item) ? null : visit((place) => place.sessionId === item.id && !place.shiftId, name),
      };
    }),
    // Guests can also belong to a shift; it is part of the programme then.
    ...event.shifts
      .filter((shift) => event.attendance.some((place) => place.shiftId === shift.id))
      .map((shift) => ({
        startsAt: shift.startsAt,
        time: timeText(shift),
        title: both(shift.name),
        text: shift.description ? both(shift.description) : null,
        location: null,
        place: passed(shift) ? null : visit((place) => place.shiftId === shift.id, both(shift.name)),
      })),
  ].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const whole = over ? null : visit((place) => !place.sessionId && !place.shiftId, title);
  const perCourse = programme.some((entry) => entry.place);

  const help = event.shifts
    .filter((shift) => shift.requirements.length && !passed(shift))
    .map((shift) => ({
      time: timeText(shift),
      title: both(shift.name),
      text: shift.description ? both(shift.description) : null,
      places: shift.requirements.map((item): Place => {
        const free = item.availability === 'available' && item.publicSignup !== 'none' && event.publicSignupEnabled;
        return {
          id: item.id,
          shiftId: shift.id,
          title: both(`${shift.name}, ${item.name}`),
          name: both(item.name),
          status:
            item.availability === 'full'
              ? placesText(0)
              : item.availability === 'closed'
                ? { de: 'Anmeldung geschlossen', en: 'Sign-up closed' }
                : item.availability === 'not_open'
                  ? NOT_OPEN
                  : free
                    ? placesText(item.remainingCount)
                    : { de: 'Nur fürs Team', en: 'Team only' },
          free,
          anonymous: item.publicSignup === 'anonymous',
        };
      }),
    }));

  const [headline, detail]: [Text, Text | null] = cancelled
    ? [{ de: 'Dieses Event ist abgesagt.', en: 'This event has been cancelled.' }, null]
    : over
      ? [{ de: 'Dieses Event ist vorbei.', en: 'This event is over.' }, null]
      : whole
        ? [
            { de: 'Mit Anmeldung', en: 'Registration needed' },
            { de: 'Für dieses Event brauchst du einen Platz.', en: 'You need a place for this event.' },
          ]
        : perCourse
          ? [
              { de: 'Anmeldung im Programm', en: 'Register in the programme' },
              {
                de: 'Such dir unten im Programm aus, wo du dabei sein willst.',
                en: 'Pick what you want to join in the programme below.',
              },
            ]
          : [
              { de: 'Einfach vorbeikommen', en: 'Just drop by' },
              { de: 'Du brauchst keine Anmeldung.', en: 'You don’t need to register.' },
            ];
  return {
    title,
    location: event.location ? both(event.location, event.locationEn) : null,
    text: event.description ? both(event.description, event.descriptionEn) : null,
    when: startsAt && endsAt ? whenOf({ startsAt, endsAt }) : null,
    day: startsAt && dayOf(startsAt),
    over,
    cancelled,
    headline,
    detail,
    whole,
    programme,
    help,
  };
}

export const allPlaces = (view: EventView): Place[] => [
  ...(view.whole ? [view.whole] : []),
  ...view.programme.flatMap((entry) => entry.place ?? []),
  ...view.help.flatMap((shift) => shift.places),
];

/** Letters of the longest word in a title; the heading shrinks so that it fits. */
export const longestWord = (title: Text) =>
  Math.max(...[title.de, pick(title, 'en')].flatMap((text) => text.split(/[\s\u00ad-]+/).map((word) => word.length)));
