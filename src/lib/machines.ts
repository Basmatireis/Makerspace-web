import type { Machine, MachineState } from './core/types';
import { duration, longDate } from './dates';
import type { Text } from './text';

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
  /** Class for the colour of the state */
  tone: 'frei' | 'lauf' | 'pause' | 'aus';
  percent: number;
  progress: Text | null;
}

const isDown = (machine: Machine) => machine.status === 'maintenance' || machine.status === 'out_of_order';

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
      tone: 'aus',
      percent: 0,
      progress: back ? { de: `voraussichtlich wieder ab ${back.de}`, en: `back around ${back.en}` } : null,
    };
  }
  const printing = RUNNING.includes(state);
  if (status && !printing) {
    const free = status === 'available';
    return {
      name,
      state: !free ? { de: 'In Verwendung', en: 'In use' } : state === 'finished' ? STATES.finished : STATES.idle,
      tone: free ? 'frei' : 'lauf',
      percent: 0,
      progress: null,
    };
  }
  const percent = printing ? Math.min(100, Math.max(0, machine.progressPercent ?? 0)) : 0;
  const left = machine.remainingMinutes ? duration(machine.remainingMinutes) : '';
  return {
    name,
    state: STATES[state] ?? STATES.unknown,
    tone: state === 'paused' ? 'pause' : printing ? 'lauf' : ['idle', 'finished'].includes(state) ? 'frei' : 'aus',
    percent,
    progress: printing
      ? left
        ? { de: `${percent} %, noch etwa ${left}`, en: `${percent}%, about ${left} left` }
        : { de: `${percent} %`, en: `${percent}%` }
      : null,
  };
}

/** The short state behind a device in the list, which may stand for several machines. */
export function deviceState(machines: Machine[]): { label: Text; tone: MachineView['tone'] } | null {
  if (!machines.length) return null;
  const views = machines.map(viewMachine);
  const free = views.filter((view) => view.tone === 'frei').length;
  if (free)
    return {
      tone: 'frei',
      label:
        machines.length > 1
          ? { de: `${free} von ${machines.length} frei`, en: `${free} of ${machines.length} free` }
          : { de: 'Frei', en: 'Free' },
    };
  // With none free, a machine at work says more than one that is broken.
  const view = views.find((item) => item.tone !== 'aus') ?? views[0]!;
  if (view.tone !== 'lauf' || !view.progress)
    return { tone: view.tone, label: view.tone === 'pause' ? { de: 'Pausiert', en: 'Paused' } : view.state };
  return { tone: 'lauf', label: { de: `Druckt, ${view.percent} %`, en: `Printing, ${view.percent}%` } };
}
