import type { Competency, OpenDay } from './core/types';
import { dayOf, shortDate, timeOf } from './dates';
import type { Text } from './text';

export interface Opening {
  open: boolean;
  /** Offen / geschlossen in two words */
  label: Text;
  detail: Text | null;
  /** The running or the next Open Day */
  next: OpenDay | null;
  /** For buttons that lead to the calendar */
  action: Text;
}

/** Whether the workshop is open now, and when it opens next. Open Days must be sorted by start. */
export function openingAt(openDays: OpenDay[], now: Date): Opening {
  const time = now.toISOString();
  const later = (instant: string) => new Date(instant).toISOString() > time;
  const next = openDays.find((day) => later(day.endsAt)) ?? null;
  const slot = next?.timeslots.find((slot) => !later(slot.startsAt) && later(slot.endsAt));
  if (next && slot) {
    const until = timeOf(slot.endsAt);
    return {
      open: true,
      next,
      label: { de: 'Jetzt offen', en: 'Open now' },
      detail: { de: `bis ${until} Uhr`, en: `until ${until}` },
      action: { de: `Jetzt offen bis ${until}`, en: `Open now until ${until}` },
    };
  }
  const label = { de: 'Gerade geschlossen', en: 'Closed right now' };
  if (!next) return { open: false, next, label, detail: null, action: { de: 'Zum Kalender', en: 'Go to calendar' } };
  const start = next.timeslots.find((slot) => later(slot.startsAt))?.startsAt ?? next.startsAt;
  const date = shortDate(dayOf(start));
  return {
    open: false,
    next,
    label,
    detail: { de: `Wieder ab ${date.de}, ${timeOf(start)}`, en: `Back on ${date.en}, ${timeOf(start)}` },
    action: { de: `Nächster Open Day: ${date.de}`, en: `Next Open Day: ${date.en}` },
  };
}

/** Staff choose in Core which competencies this website may show, and how; the Open Days themselves name all of them. */
export function onlyShown(days: OpenDay[], shown: Competency[] | undefined): OpenDay[] {
  if (!shown) return days;
  const byId = new Map(shown.map((item) => [item.id, item]));
  return days.map((day) => ({ ...day, competencies: day.competencies.flatMap((item) => byId.get(item.id) ?? []) }));
}
