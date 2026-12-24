import type { Text } from './text';

/** A calendar day in Graz as YYYY-MM-DD. */
export type Day = string;

const ZONE = 'Europe/Vienna';
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('de-AT', {
  timeZone: ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const MONTHS_DE = 'Jänner Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
const MONTHS_EN = 'January February March April May June July August September October November December'.split(' ');
const DAYS_DE = 'Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Samstag'.split(' ');
const DAYS_EN = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');

export const dayOf = (instant: Date | string): Day => dayFormat.format(new Date(instant));
export const timeOf = (instant: Date | string) => timeFormat.format(new Date(instant)).replace(/^0/, '');

// Days are calculated in UTC, where every day has 24 hours.
const utc = (day: Day) => new Date(`${day}T00:00:00Z`);
export const addDays = (day: Day, count: number): Day =>
  new Date(utc(day).getTime() + count * 864e5).toISOString().slice(0, 10);
export const daysBetween = (from: Day, to: Day) => Math.round((utc(to).getTime() - utc(from).getTime()) / 864e5);
/** 0 is Monday, 6 is Sunday. */
export const weekdayIndex = (day: Day) => (utc(day).getUTCDay() + 6) % 7;
export const mondayOf = (day: Day): Day => addDays(day, -weekdayIndex(day));
export const monthOf = (day: Day) => day.slice(0, 7);

const parts = (day: Day) => ({
  y: +day.slice(0, 4),
  m: +day.slice(5, 7) - 1,
  d: +day.slice(8),
  w: utc(day).getUTCDay(),
});

export const dayNumber = (day: Day): Text => ({ de: `${parts(day).d}.`, en: `${parts(day).d}` });
export const monthName = (day: Day): Text => ({ de: MONTHS_DE[parts(day).m]!, en: MONTHS_EN[parts(day).m]! });
export const monthShort = (day: Day): Text => ({
  de: monthName(day).de.slice(0, 3),
  en: monthName(day).en!.slice(0, 3),
});
export const weekdayName = (index: number): Text => ({ de: DAYS_DE[(index + 1) % 7]!, en: DAYS_EN[(index + 1) % 7]! });
export const weekdayLong = (day: Day): Text => weekdayName(weekdayIndex(day));
export const weekdayShort = (day: Day): Text => ({
  de: weekdayLong(day).de.slice(0, 2),
  en: weekdayLong(day).en!.slice(0, 3),
});

/** 7. Jänner / 7 January */
export const longDate = (day: Day): Text => {
  const { d, m } = parts(day);
  return { de: `${d}. ${MONTHS_DE[m]}`, en: `${d} ${MONTHS_EN[m]}` };
};
/** Do 7. Jänner / Thu 7 January */
export const dayDate = (day: Day): Text => ({
  de: `${weekdayShort(day).de} ${longDate(day).de}`,
  en: `${weekdayShort(day).en} ${longDate(day).en}`,
});
/** Do 7.1. / Thu 7 Jan */
export const shortDate = (day: Day): Text => {
  const { d, m } = parts(day);
  return {
    de: `${weekdayShort(day).de} ${d}.${m + 1}.`,
    en: `${weekdayShort(day).en} ${d} ${MONTHS_EN[m]!.slice(0, 3)}`,
  };
};
/** 23.12.2026 / 23 Dec 2026 */
export const fullDate = (instant: Date | string): Text => {
  const { d, m, y } = parts(dayOf(instant));
  return { de: `${d}.${m + 1}.${y}`, en: `${d} ${MONTHS_EN[m]!.slice(0, 3)} ${y}` };
};
/** Oktober 2026 / October 2026 */
export const monthYear = (instant: Date | string): Text => {
  const { m, y } = parts(dayOf(instant));
  return { de: `${MONTHS_DE[m]} ${y}`, en: `${MONTHS_EN[m]} ${y}` };
};

/** 16–19 Uhr / 16–19h; with minutes where there are some */
export const timeRange = (start: string, end: string): Text => {
  const short = `${timeOf(start)}–${timeOf(end)}`.replace(/:00/g, '');
  return { de: `${short} Uhr`, en: short.includes(':') ? short : `${short}h` };
};
/** 16:00 bis 19:00 / 16:00 to 19:00 */
export const timeSpan = (start: string, end: string): Text => ({
  de: `${timeOf(start)} bis ${timeOf(end)}`,
  en: `${timeOf(start)} to ${timeOf(end)}`,
});

export const duration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  return [hours ? `${hours} h` : '', minutes % 60 || !hours ? `${Math.round(minutes % 60)} min` : '']
    .filter(Boolean)
    .join(' ');
};
