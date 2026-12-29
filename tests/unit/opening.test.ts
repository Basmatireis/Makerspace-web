import { describe, expect, it } from 'vitest';
import type { Competency, Machine, OpenDay } from '../../src/lib/core/types';
import { onlyShown, openingAt, openingFor } from '../../src/lib/opening';

const slot = (from: string, to: string) => ({ startsAt: `2027-01-07T${from}:00Z`, endsAt: `2027-01-07T${to}:00Z` });
const day: OpenDay = {
  id: '1',
  ...slot('09:00', '18:00'),
  timeslots: [slot('09:00', '11:00'), slot('15:00', '18:00')],
  status: 'scheduled',
  competencies: [],
};

describe('openingAt', () => {
  it('is open within a time slot', () => {
    const opening = openingAt([day], new Date('2027-01-07T15:00:00Z'));
    expect(opening.open).toBe(true);
    expect(opening.detail?.de).toBe('bis 19:00 Uhr');
  });
  it('is closed between two slots and names the next one', () => {
    const opening = openingAt([day], new Date('2027-01-07T12:00:00Z'));
    expect(opening.open).toBe(false);
    expect(opening.detail?.de).toBe('Wieder ab Do 7.1., 16:00');
  });
  it('has nothing to announce after the last day', () => {
    expect(openingAt([day], new Date('2027-01-07T18:00:00Z'))).toMatchObject({ open: false, next: null, detail: null });
  });
});

describe('onlyShown', () => {
  const [laser, aid] = [
    { id: 'l', label: 'Lasern' },
    { id: 'a', label: 'Erste Hilfe' },
  ];
  const days = [{ ...day, competencies: [laser, aid] }];
  it('leaves out what staff do not show on the website', () => {
    expect(onlyShown(days, [laser])[0]?.competencies).toEqual([laser]);
    expect(onlyShown(days, [])[0]?.competencies).toEqual([]);
  });
  it('takes over the look staff chose', () => {
    const look = { ...laser, icon: 'drill', drawing: 'lathe' };
    expect(onlyShown(days, [look])[0]?.competencies).toEqual([look]);
  });
  it('changes nothing with a Core that has no such list', () => expect(onlyShown(days, undefined)).toBe(days));
});

describe('openingFor', () => {
  const now = new Date('2027-01-05T12:00:00Z');
  const on = (date: string, ...labels: string[]): OpenDay => {
    const time = { startsAt: `${date}T15:00:00Z`, endsAt: `${date}T18:00:00Z` };
    const competencies = labels.map((label) => ({ id: label, label }));
    return { id: date, ...time, timeslots: [time], status: 'scheduled', competencies };
  };
  const days = [on('2027-01-07', '3D printing'), on('2027-01-12', 'Sticken', 'Löten'), on('2027-01-13', 'Elektronik')];
  const button = (device: string, competencies: Competency[] = [], machines: Machine[] = []) => {
    const { path, text } = openingFor(device, days, competencies, machines, now);
    return [path, text.de];
  };

  it('opens the calendar with what the device is for', () => {
    expect(button('prusa-core-one')).toEqual(['/kalender?was=3d-printing', 'Nächster Open Day: Do 7.1.']);
  });
  it('names the first date with someone there for it', () => {
    expect(button('brother-pr1055x')).toEqual(['/kalender?was=sticken', 'Passender Open Day: Di 12.1.']);
  });
  it('takes the competency that is on first', () => {
    const planned = [{ id: 'e', label: 'Elektronik' }];
    expect(button('elektronik', planned)).toEqual(['/kalender?was=loeten', 'Passender Open Day: Di 12.1.']);
  });
  it('names no date if nobody is planned or the machine is down', () => {
    expect(button('muse-a3', [{ id: 'l', label: 'Lasern' }])).toEqual(['/kalender?was=lasern', 'Zum Kalender']);
    const broken: Machine = {
      name: 'Brother',
      device: 'brother-pr1055x',
      state: 'unknown',
      status: 'out_of_order',
      progressPercent: null,
      remainingMinutes: null,
    };
    expect(button('brother-pr1055x', [], [broken])).toEqual(['/kalender?was=sticken', 'Zum Kalender']);
  });
  it('opens the whole calendar for a device that no competency needs', () => {
    const others = [{ id: 'h', label: 'Erste Hilfe' }];
    expect(openingFor('elektronik', [on('2027-01-07', 'Erste Hilfe')], others, [], now)).toMatchObject({
      path: '/kalender',
      text: { de: 'Nächster Open Day: Do 7.1.' },
    });
  });
  it('follows the drawing chosen in Core if the name says nothing', () => {
    expect(button('drehbank', [{ id: 'x', label: 'Metall', drawing: 'lathe' }])[0]).toBe('/kalender?was=metall');
  });
});
