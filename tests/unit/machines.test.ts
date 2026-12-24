import { describe, expect, it } from 'vitest';
import type { Machine } from '../../src/lib/core/types';
import { deviceState, forStartPage, viewMachine } from '../../src/lib/machines';

const machine = (values: Partial<Machine>): Machine => ({
  name: 'M',
  device: 'm',
  state: 'unknown',
  progressPercent: null,
  remainingMinutes: null,
  ...values,
});
const printing = { state: 'printing', progressPercent: 40, remainingMinutes: 90 } as const;

describe('machines', () => {
  it('never calls a broken machine free, whatever the printer reports', () => {
    const view = viewMachine(machine({ status: 'out_of_order', availableFrom: '2027-01-11', state: 'idle' }));
    expect(view).toMatchObject({ tone: 'aus', state: { de: 'Außer Betrieb' } });
    expect(view.progress).toEqual({ de: 'wieder ab etwa 11. Jänner', en: 'back around 11 January' });
    expect(viewMachine(machine({ status: 'maintenance', ...printing })).state.de).toBe('In Wartung');
  });
  it('knows machines without a connection by their status', () => {
    expect(viewMachine(machine({ status: 'available' })).state.de).toBe('Frei');
    expect(viewMachine(machine({ status: 'in_use' }))).toMatchObject({ tone: 'belegt', progress: null });
  });
  it('shows the progress of a printer at work', () => {
    expect(viewMachine(machine({ status: 'in_use', ...printing })).progress?.de).toBe('40 %, noch etwa 1 h 30 min');
  });
  it('works with a Core that sends no status', () => {
    expect(viewMachine(machine({ state: 'idle' })).state.de).toBe('Frei');
    expect(viewMachine(machine({})).state.de).toBe('Nicht erreichbar');
  });
  it('sums up several machines of one device', () => {
    const broken = machine({ status: 'out_of_order' });
    const chosen = machine({ onStartPage: true });
    expect(forStartPage([chosen, machine({ onStartPage: false })])).toEqual([chosen]);
    expect(forStartPage([broken])).toEqual([broken]);
    expect(deviceState([broken, machine({ status: 'available' })])?.label.de).toBe('1 von 2 frei');
    expect(deviceState([broken, machine({ status: 'in_use', ...printing })])?.label.de).toBe('Druckt, 40 %');
    expect(deviceState([machine({ status: 'in_use' })])?.label.de).toBe('In Verwendung');
    expect(deviceState([broken])?.label.de).toBe('Außer Betrieb');
    const limited = machine({ status: 'available', limited: true });
    expect(deviceState([limited, broken])).toMatchObject({ tone: 'eing', label: { de: 'Eingeschränkt' } });
    expect(deviceState([limited, machine({ status: 'available' })])?.label.de).toBe('2 von 2 frei');
  });
});
