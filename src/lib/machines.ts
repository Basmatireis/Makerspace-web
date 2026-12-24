import type { Machine, MachineState } from './core/types';
import { duration } from './dates';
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

export function viewMachine(machine: Machine): MachineView {
  const running = RUNNING.includes(machine.state);
  const percent = running ? Math.min(100, Math.max(0, machine.progressPercent ?? 0)) : 0;
  const left = machine.remainingMinutes ? duration(machine.remainingMinutes) : '';
  return {
    name: machine.name,
    state: STATES[machine.state] ?? STATES.unknown,
    tone:
      machine.state === 'paused'
        ? 'pause'
        : running
          ? 'lauf'
          : ['idle', 'finished'].includes(machine.state)
            ? 'frei'
            : 'aus',
    percent,
    progress: running
      ? left
        ? { de: `${percent} %, noch etwa ${left}`, en: `${percent}%, about ${left} left` }
        : { de: `${percent} %`, en: `${percent}%` }
      : null,
  };
}

/** The short state behind a device in the list, which may stand for several machines. */
export function deviceState(machines: Machine[]): { label: Text; tone: MachineView['tone'] } | null {
  if (!machines.length) return null;
  const free = machines.filter((machine) => ['idle', 'finished'].includes(machine.state)).length;
  if (free)
    return {
      tone: 'frei',
      label:
        machines.length > 1
          ? { de: `${free} von ${machines.length} frei`, en: `${free} of ${machines.length} free` }
          : { de: 'Frei', en: 'Free' },
    };
  const view = viewMachine(machines[0]!);
  if (view.tone !== 'lauf')
    return { tone: view.tone, label: view.tone === 'pause' ? { de: 'Pausiert', en: 'Paused' } : view.state };
  return { tone: 'lauf', label: { de: `Druckt, ${view.percent} %`, en: `Printing, ${view.percent}%` } };
}
