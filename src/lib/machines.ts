import type { Machine, MachineState } from './core/types';
import { duration, longDate, type Day } from './dates';
import { deviceOf } from './devices';
import { usesDevice } from './site';
import type { Text } from './text';
import { PLACES } from '../scripts/machines/places.js';

const STATES: Record<MachineState, Text> = {
  idle: { de: 'Frei', en: 'Free' },
  preparing: { de: 'Startet gerade', en: 'Starting' },
  printing: { de: 'Druckt', en: 'Printing' },
  paused: { de: 'Druck pausiert', en: 'Print paused' },
  finished: { de: 'Fertig', en: 'Done' },
  failed: { de: 'Druck gestoppt', en: 'Print stopped' },
  unknown: { de: 'Nicht erreichbar', en: 'Not connected' },
};
const RUNNING: MachineState[] = ['preparing', 'printing', 'paused'];

export interface MachineView {
  name: string;
  state: Text;
  /** Class for the colour and the sign of the state */
  tone: 'frei' | 'lauf' | 'belegt' | 'pause' | 'eing' | 'wartung' | 'aus';
  /** How far the work is, null if nobody knows or the machine does not work */
  percent: number | null;
  progress: Text | null;
}

/** The machines of the devices that stand on the start page. */
export const forStartPage = (machines: Machine[]) => machines.filter((machine) => deviceOf(machine.device)?.home);

export const isDown = (machine: Machine) => machine.status === 'maintenance' || machine.status === 'out_of_order';

/** How far the work is and how long it still takes, from the printer or the planned time of a run entered by hand. */
function progressOf({ progressPercent, remainingMinutes }: Machine): Pick<MachineView, 'percent' | 'progress'> {
  const percent = progressPercent === null ? null : Math.min(100, Math.max(0, progressPercent));
  const left = remainingMinutes ? duration(remainingMinutes) : '';
  const parts = (share: string, rest: string) => [percent !== null && share, left && rest].filter(Boolean).join(', ');
  const de = parts(`${percent} %`, `noch etwa ${left}`);
  return { percent, progress: de ? { de, en: parts(`${percent}%`, `about ${left} left`) } : null };
}

export function viewMachine(machine: Machine): MachineView {
  const { name, status, state } = machine;
  if (isDown(machine)) {
    const back = machine.availableFrom && longDate(machine.availableFrom);
    return {
      name,
      state:
        status === 'maintenance'
          ? { de: 'In Wartung', en: 'Maintenance' }
          : { de: 'Außer Betrieb', en: 'Out of order' },
      tone: status === 'maintenance' ? 'wartung' : 'aus',
      percent: null,
      progress: back ? { de: `wieder ab etwa ${back.de}`, en: `back around ${back.en}` } : null,
    };
  }
  const printing = RUNNING.includes(state);
  if (status && !printing) {
    const free = status === 'available';
    if (free && machine.limited)
      return { name, state: { de: 'Eingeschränkt', en: 'Limited use' }, tone: 'eing', percent: null, progress: null };
    if (!free) return { name, state: { de: 'In Verwendung', en: 'In use' }, tone: 'belegt', ...progressOf(machine) };
    return {
      name,
      state: state === 'finished' ? STATES.finished : STATES.idle,
      tone: 'frei',
      percent: null,
      progress: null,
    };
  }
  return {
    name,
    state: STATES[state] ?? STATES.unknown,
    tone: state === 'paused' ? 'pause' : printing ? 'lauf' : ['idle', 'finished'].includes(state) ? 'frei' : 'aus',
    ...(printing ? progressOf(machine) : { percent: null, progress: null }),
  };
}

/** The short state behind a device in the list, which may stand for several machines. */
export function deviceState(
  machines: Machine[],
): { label: Text; tone: MachineView['tone']; percent: number | null } | null {
  if (!machines.length) return null;
  const views = machines.map(viewMachine);
  const free = views.filter((view) => view.tone === 'frei' || view.tone === 'eing').length;
  if (views.some((view) => view.tone === 'frei'))
    return {
      tone: 'frei',
      percent: null,
      label:
        machines.length > 1
          ? { de: `${free} von ${machines.length} frei`, en: `${free} of ${machines.length} free` }
          : { de: 'Frei', en: 'Free' },
    };
  // With none free, a machine at work says more than one that is broken.
  const view =
    views.find((item) => item.tone === 'eing') ??
    views.find((item) => !['aus', 'wartung'].includes(item.tone)) ??
    views[0]!;
  const { tone, percent } = view;
  if (tone !== 'lauf' || percent === null)
    return { tone, percent, label: tone === 'pause' ? { de: 'Pausiert', en: 'Paused' } : view.state };
  return { tone, percent, label: { de: `Druckt, ${percent} %`, en: `Printing, ${percent}%` } };
}

/** Whether a machine will still be broken or in maintenance on a day. */
const isDownOn = (machine: Machine, day: Day) =>
  isDown(machine) && (!machine.availableFrom || day < machine.availableFrom);

/** The machines for a competency, by its label and the drawing it shows. */
export const machinesFor = (label: string, machines: Machine[], drawing?: string) =>
  machines.filter((machine) => usesDevice(label, machine.device, drawing));

/** Why a competency is not possible on a day: every machine for it is down. Null if it is possible. */
export function missingOn(label: string, day: Day, machines: Machine[], drawing?: string): Text | null {
  const all = machinesFor(label, machines, drawing);
  if (!all.length || !all.every((machine) => isDownOn(machine, day))) return null;
  return all[0]!.status === 'maintenance'
    ? { de: 'Gerät in Wartung', en: 'Under maintenance' }
    : { de: 'Gerät außer Betrieb', en: 'Out of order' };
}

/** A note that a machine for a competency is down on one of these days, or has limits. */
export function outageOf(
  label: string,
  days: Day[],
  machines: Machine[],
  drawing?: string,
): { tone: 'wartung' | 'aus' | 'eing'; title: Text; detail: Text | null } | null {
  const all = machinesFor(label, machines, drawing);
  const machine =
    all.find((item) => days.some((day) => isDownOn(item, day))) ?? all.find((item) => item.limited && !isDown(item));
  if (!machine) return null;
  const alone = all.filter((item) => item.device === machine.device).length === 1;
  const sign = alone ? PLACES[machine.device]?.name : undefined;
  const [de = machine.name, en = de] = sign ?? [];
  const care = machine.status === 'maintenance';
  if (!isDown(machine))
    return {
      tone: 'eing',
      title: { de: `${de} eingeschränkt`, en: `${en}: limited use` },
      detail:
        all.length > 1
          ? { de: 'Andere Geräte dafür gehen weiterhin.', en: 'Other machines for this still work.' }
          : null,
    };
  const back = machine.availableFrom && longDate(machine.availableFrom);
  return {
    tone: care ? 'wartung' : 'aus',
    title: care
      ? { de: `${de} in Wartung`, en: `${en} under maintenance` }
      : { de: `${de} außer Betrieb`, en: `${en} out of order` },
    detail: all.some((item) => !isDown(item))
      ? { de: 'Andere Geräte dafür gehen weiterhin.', en: 'Other machines for this still work.' }
      : back
        ? { de: `Wieder ab etwa ${back.de}`, en: `Back around ${back.en}` }
        : null,
  };
}
