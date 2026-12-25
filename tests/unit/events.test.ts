import { describe, expect, it } from 'vitest';
import { contrast, eventColors } from '../../src/lib/color';
import type { EventSummary, PublicEvent } from '../../src/lib/core/types';
import { cancelPathFrom } from '../../src/lib/event-signup';
import { cardOf, daysOf, modelOf, nextMeeting, recentlyOver, shorten, viewEvent, whenOf } from '../../src/lib/events';

const now = new Date('2027-01-10T12:00:00Z');
const summary: EventSummary = {
  publicId: 'e'.repeat(43),
  title: { de: 'Stick-Workshop' },
  description: null,
  location: null,
  color: '#9f1853',
  status: 'confirmed',
  startsAt: '2027-01-15T15:30:00Z',
  endsAt: '2027-01-15T18:00:00Z',
  registration: null,
};
const event: PublicEvent = {
  title: 'Workshop',
  titleEn: null,
  description: null,
  descriptionEn: null,
  location: 'Makerspace',
  locationEn: null,
  color: '#9f1853',
  status: 'confirmed',
  publicSignupEnabled: true,
  hasBanner: false,
  sessions: [
    {
      id: 's1',
      name: 'Kurs',
      nameEn: null,
      location: 'Makerspace',
      locationEn: null,
      description: null,
      descriptionEn: null,
      startsAt: '2027-01-15T15:30:00Z',
      endsAt: '2027-01-15T18:00:00Z',
    },
  ],
  shifts: [],
  files: [],
  attendance: [],
};
const place = { id: 'a1', shiftId: null, capacity: 8, freePlaces: 1, publicSignup: 'verified', open: true } as const;

describe('events', () => {
  it('lists past events for six months', () => {
    const ended = (endsAt: string) => ({ endsAt });
    const events = [ended('2027-01-09T18:00:00Z'), ended('2026-07-11T18:00:00Z'), ended('2026-07-10T18:00:00Z')];
    expect(recentlyOver(events, now)).toEqual(events.slice(0, 2));
  });
  it('finds the meeting that is on or comes next', () => {
    const entry = (title: string, day: string) => ({
      title,
      startsAt: `${day}T11:00:00Z`,
      endsAt: `${day}T13:00:00Z`,
      location: '',
    });
    const [over, on, later] = ['2027-01-09', '2027-01-10', '2027-02-10'].map((day) => entry('Sitzung', day));
    const other = entry('Workshop', '2027-01-10');
    expect(nextMeeting([later!, other, on!, over!], now)).toBe(on);
    expect(nextMeeting([other, over!], now)).toBeUndefined();
  });
  it('counts a night to the evening before, and other days on their own', () => {
    expect(daysOf({ startsAt: '2027-01-15T19:00:00Z', endsAt: '2027-01-16T01:00:00Z' })).toEqual(['2027-01-15']);
    const weekend = { startsAt: '2027-01-15T15:00:00Z', endsAt: '2027-01-17T11:00:00Z' };
    expect(daysOf(weekend)).toHaveLength(3);
    expect(whenOf(weekend)).toMatchObject({ date: { de: 'Fr 15. Jänner bis 17. Jänner' }, time: { de: 'ab 16 Uhr' } });
  });
  it('shows what was chosen in Core, else a drawing by the title', () => {
    expect(cardOf(summary)).toMatchObject({ model: 'pr1055x', image: null });
    expect(cardOf({ ...summary, drawing: 'lathe', hasBanner: false })).toMatchObject({
      model: 'drehbank',
      image: null,
    });
    expect(cardOf({ ...summary, drawing: 'a newer one' }).model).toBe('pr1055x');
    expect(cardOf({ ...summary, hasBanner: true }).image).toBe(`/events/${summary.publicId}/banner?place=overview`);
  });
  it('says on the card whether there are places', () => {
    const status = (values: Partial<EventSummary>) => cardOf({ ...summary, ...values }).status.de;
    expect(status({})).toBe('Einfach vorbeikommen');
    expect(status({ registration: { state: 'open', freePlaces: 1 } })).toBe('1 Platz frei');
    expect(status({ registration: { state: 'open', freePlaces: null } })).toBe('Mit Anmeldung');
    expect(status({ registration: { state: 'full', freePlaces: 0 } })).toBe('Ausgebucht');
    expect(status({ status: 'cancelled', registration: { state: 'open', freePlaces: 3 } })).toBe('Abgesagt');
  });
  it('offers places of the event or of an entry of its programme', () => {
    const whole = viewEvent({ ...event, attendance: [{ ...place, sessionId: null }] }, now);
    expect(whole).toMatchObject({ headline: { de: 'Mit Anmeldung' }, whole: { free: true } });
    const course = viewEvent({ ...event, attendance: [{ ...place, sessionId: 's1' }] }, now);
    expect(course.whole).toBeNull();
    expect(course.programme[0]!.place).toMatchObject({ free: true, status: { de: '1 Platz frei' } });
    const members = viewEvent({ ...event, attendance: [{ ...place, sessionId: null, publicSignup: 'none' }] }, now);
    expect(members.whole).toMatchObject({ free: false, status: { de: 'Nur für Mitglieder' } });
  });
  it('takes no sign-ups once an event is over or cancelled', () => {
    const attendance = [{ ...place, sessionId: null }];
    expect(viewEvent({ ...event, attendance }, new Date('2027-01-16T00:00:00Z'))).toMatchObject({
      over: true,
      whole: null,
    });
    expect(viewEvent({ ...event, attendance, status: 'cancelled' }, now)).toMatchObject({
      headline: { de: 'Dieses Event ist abgesagt.' },
      whole: null,
    });
  });
  it('keeps the text on every colour readable', () => {
    for (const color of ['#000000', '#ffffff', '#808080', '#198038', '#ee538b', '#1192e8', '#ffbf00', 'nonsense']) {
      const { area, dimmed, text } = eventColors(color);
      expect(contrast(area, text)).toBeGreaterThanOrEqual(4.6);
      expect(contrast(dimmed, text)).toBeGreaterThanOrEqual(4.6);
    }
  });
  it('shortens a description at the end of a sentence or word', () => {
    expect(shorten('Kurz.\n\nMehr.')).toBe('Kurz.');
    const long = `Bring dein Rad mit, wir reparieren es gemeinsam. ${'Und noch viel mehr Text dazu '.repeat(10)}`;
    expect(shorten(long)).toBe('Bring dein Rad mit, wir reparieren es gemeinsam.');
    expect(shorten('wort '.repeat(60))).toMatch(/wort …$/);
  });
  it('draws a machine that fits the title', () => {
    expect(modelOf('Repair-Café', 'x')).toBe('messgeraet');
    expect(modelOf('Löt-Workshop', 'x')).toBe('werkbank');
    expect(modelOf('Spieleabend', 'x')).toBe(modelOf('Spieleabend', 'x'));
  });
  it('takes only the token from the private link', () => {
    const token = 'a'.repeat(43);
    expect(cancelPathFrom(`https://elsewhere.example/x#token=${token}`, true)).toBe(
      `/events/absagen?hilfe#token=${token}`,
    );
    expect(cancelPathFrom('javascript:alert(1)', false)).toBeNull();
  });
});
