import { describe, expect, it } from 'vitest';
import { dayOf, daysBetween, duration, mondayOf, shortDate, timeRange } from '../../src/lib/dates';

describe('dates in Graz', () => {
  it('uses the day and time of Vienna, not of the server', () => {
    expect(dayOf('2026-12-31T23:30:00Z')).toBe('2027-01-01');
    expect(timeRange('2027-01-07T15:00:00Z', '2027-01-07T18:00:00Z')).toEqual({ de: '16–19 Uhr', en: '16–19h' });
    expect(timeRange('2027-07-07T14:00:00Z', '2027-07-07T17:30:00Z').de).toBe('16–19:30 Uhr');
  });
  it('counts days across the change to summer time', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(mondayOf('2027-03-28')).toBe('2027-03-22');
  });
  it('writes short dates and lengths', () => {
    expect(shortDate('2027-01-07')).toEqual({ de: 'Do 7.1.', en: 'Thu 7 Jan' });
    expect([duration(0), duration(48), duration(120), duration(185)]).toEqual(['0 min', '48 min', '2 h', '3 h 5 min']);
  });
});
