import { describe, expect, it } from 'vitest';
import type { OpenDay } from '../../src/lib/core/types';
import { onlyShown, openingAt } from '../../src/lib/opening';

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
