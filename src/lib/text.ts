export type Lang = 'de' | 'en';

/** A text in both languages. Without English the German text is shown. */
export interface Text {
  de: string;
  en?: string | null;
}

export const pick = (text: Text, lang: Lang) => (lang === 'en' && text.en) || text.de;

/** Joins texts and plain strings to one text. */
export function join(parts: (Text | string)[], separator = ''): Text {
  const as = (lang: Lang) => parts.map((part) => (typeof part === 'string' ? part : pick(part, lang))).join(separator);
  return { de: as('de'), en: as('en') };
}

const same = (text: string): Text => ({ de: text, en: text });
export { same as untranslated };

// Core knows competencies, breaks, holidays and materials only in German.
const KNOWN: Record<string, string> = {
  '3D-Druck': '3D printing',
  Laser: 'Laser cutting',
  Lasern: 'Laser cutting',
  Lasercutten: 'Laser cutting',
  Sticken: 'Embroidery',
  Fräsen: 'Milling',
  Drehen: 'Turning',
  Fahrradreparatur: 'Bike repair',
  Löten: 'Soldering',
  Elektronik: 'Electronics',
  'UV-Druck': 'UV printing',
  Sublimationsdruck: 'Sublimation printing',
  Folienschnitt: 'Vinyl cutting',
  '3D-Scan': '3D scanning',
  Bohren: 'Drilling',
  Siebdruck: 'Screen printing',
  Weihnachtspause: 'Christmas break',
  Weihnachtsferien: 'Christmas break',
  Semesterferien: 'Semester break',
  Osterferien: 'Easter break',
  Pfingstferien: 'Pentecost break',
  Sommerferien: 'Summer break',
  Neujahr: 'New Year’s Day',
  'Heilige Drei Könige': 'Epiphany',
  Ostersonntag: 'Easter Sunday',
  Ostermontag: 'Easter Monday',
  Staatsfeiertag: 'Labour Day',
  'Christi Himmelfahrt': 'Ascension Day',
  Pfingstsonntag: 'Pentecost',
  Pfingstmontag: 'Whit Monday',
  Fronleichnam: 'Corpus Christi',
  'Mariä Himmelfahrt': 'Assumption Day',
  Nationalfeiertag: 'National Day',
  Allerheiligen: 'All Saints’ Day',
  'Mariä Empfängnis': 'Immaculate Conception',
  Christtag: 'Christmas Day',
  Weihnachten: 'Christmas Day',
  Stefanitag: 'St Stephen’s Day',
  Stephanstag: 'St Stephen’s Day',
};

/** A German name from Core with its English name, if the website knows one. */
export const known = (german: string): Text => ({ de: german, en: KNOWN[german] ?? null });

/** Lower case at the start for use inside an English sentence; keeps 3D and UV. */
export const inner = (text: Text): Text => ({
  de: text.de,
  en: text.en && !/^[A-Z0-9]{2}/.test(text.en) ? text.en[0]!.toLowerCase() + text.en.slice(1) : text.en,
});

export function slugify(value: string): string {
  const map: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
  return value
    .toLowerCase()
    .replace(/[äöüß]/g, (letter) => map[letter]!)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
