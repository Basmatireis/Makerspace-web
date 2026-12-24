// How jobs, prints and amounts are written out.
import { duration, fullDate, timeOf } from '../dates';
import { known, untranslated, type Text } from '../text';
import type { Job, JobStatus, Money, Order, Print } from './types';

/** 4,40 € / €4.40 */
export function euro(amount: Money): Text {
  const [whole = '0', cents = ''] = amount.split('.');
  const fraction = cents.padEnd(2, '0').slice(0, 2);
  return {
    de: `${whole.replace(/\B(?=(\d{3})+$)/g, '.')},${fraction} €`,
    en: `€${whole.replace(/\B(?=(\d{3})+$)/g, ',')}.${fraction}`,
  };
}
export const isZero = (amount: Money) => Number(amount) === 0;

/** 148 g / 0,5 h */
export function amountOf(quantity: string, unit: string): Text {
  const value = Number(quantity);
  if (!Number.isFinite(value)) return untranslated(`${quantity} ${unit}`);
  const write = (locale: string) => `${value.toLocaleString(locale, { maximumFractionDigits: 2 })} ${unit}`;
  return { de: write('de-DE'), en: write('en-GB') };
}

const STATUS: Record<JobStatus, { text: Text; tone: '' | 'lauf' | 'schlecht' }> = {
  planned: { text: { de: 'Geplant', en: 'Planned' }, tone: '' },
  running: { text: { de: 'Läuft', en: 'Running' }, tone: 'lauf' },
  ended: { text: { de: 'Beendet', en: 'Ended' }, tone: '' },
  successful: { text: { de: 'Fertig', en: 'Done' }, tone: '' },
  partial_failure: { text: { de: 'Teilweise gelungen', en: 'Partly done' }, tone: 'schlecht' },
  failed: { text: { de: 'Fehlgeschlagen', en: 'Failed' }, tone: 'schlecht' },
  cancelled: { text: { de: 'Abgebrochen', en: 'Cancelled' }, tone: 'schlecht' },
};
export const statusOf = (status: JobStatus) => STATUS[status] ?? STATUS.ended;
export const printStatus = (print: Print) => statusOf(print.endedAt ? (print.outcome ?? 'ended') : 'running');

export const processOf = (job: Job) => known(job.process);
export const lengthOf = (seconds: number) => untranslated(duration(Math.round(seconds / 60)));
export const clock = (instant: string): Text => ({ de: `${timeOf(instant)} Uhr`, en: timeOf(instant) });

const ORDER: Record<Order['state'], Text> = {
  open: { de: 'Offen', en: 'Open' },
  invoiced: { de: 'Über Rechnung', en: 'Invoiced' },
  paid: { de: 'Bezahlt', en: 'Paid' },
  reversed: { de: 'Storniert', en: 'Reversed' },
};
export const orderState = (order: Order) => ORDER[order.state] ?? ORDER.open;

/** Why a print has no timelapse, or null where there is nothing to say. */
export function timelapseNote(print: Print): Text | null {
  if (print.timelapse || !print.endedAt) return null;
  switch (print.timelapseStatus?.state) {
    case 'pending':
      return { de: 'Der Zeitraffer wird noch geholt.', en: 'The timelapse is still being fetched.' };
    case 'expired':
      return { de: 'Der Zeitraffer wurde schon gelöscht.', en: 'The timelapse has been deleted.' };
    case 'not_found':
    case 'failed':
      return { de: 'Zu diesem Druck gibt es keinen Zeitraffer.', en: 'There is no timelapse of this print.' };
    default:
      return null;
  }
}

/** Jobs and settled orders in one list, newest first. */
export function history(jobs: Job[], orders: Order[]) {
  const made = jobs.map((job) => ({
    at: job.endedAt ?? job.startedAt,
    kind: 'job' as const,
    path: `/konto/jobs/${job.id}`,
    title: job.title,
    detail: {
      de: `${statusOf(job.status).text.de}, ${job.machineName}`,
      en: `${statusOf(job.status).text.en}, ${job.machineName}`,
    },
  }));
  const settled = orders.map((order) => ({
    at: order.createdAt,
    kind: 'geld' as const,
    path: '/konto/kosten',
    title: order.reference,
    detail: {
      de: `${euro(order.total).de}, ${orderState(order).de.toLowerCase()}`,
      en: `${euro(order.total).en}, ${orderState(order).en!.toLowerCase()}`,
    },
  }));
  return [...made, ...settled]
    .filter((item): item is typeof item & { at: string } => !!item.at)
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item) => ({ ...item, date: fullDate(item.at) }));
}
