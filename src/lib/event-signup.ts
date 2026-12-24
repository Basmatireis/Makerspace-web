// Taking and giving back a place at an event. Core mails a code to prove the address; this server only passes it on.
import type { AstroGlobal } from 'astro';
import { Account } from './account/client';
import { readSession } from './account/cookie';
import { clientOf, Limit } from './account/limit';
import { call } from './core/call';
import { CoreError, forgetEvents } from './core/public';
import type { Place } from './events';
import type { Text } from './text';

export interface Visitor {
  firstName: string;
  lastName: string;
  email: string;
}
export interface SignupState {
  place: Place;
  step: 'details' | 'code' | 'done';
  anonymous: boolean;
  visitor: Visitor;
  problem: Text | null;
  /** Path of the private link to cancel, with the token behind the # */
  cancelPath: string | null;
}

const PROBLEMS = {
  many: {
    de: 'Das waren viele Versuche. Warte bitte eine Viertelstunde.',
    en: 'That was a lot of tries. Please wait a quarter of an hour.',
  },
  away: {
    de: 'Das hat gerade nicht geklappt. Versuch es bitte in ein paar Minuten noch einmal.',
    en: 'That didn’t work just now. Please try again in a few minutes.',
  },
  fields: {
    de: 'Schau bitte noch einmal auf Name und E-Mail-Adresse.',
    en: 'Please check your name and email address.',
  },
  code: {
    de: 'Dieser Code stimmt nicht oder ist abgelaufen.',
    en: 'This code is wrong or has expired.',
  },
  taken: {
    de: 'Dieser Platz ist nicht mehr frei, oder du hast ihn schon.',
    en: 'This place is no longer free, or you already have it.',
  },
} satisfies Record<string, Text>;

// One limit for all event pages, kept as long as the server runs. Core sees only this server and cannot tell people apart.
const limit = () => ((globalThis as { eventLimit?: Limit }).eventLimit ??= new Limit(12, 15 * 60_000));

const json = (path: string, body: unknown) => call(path, { method: 'POST', body: JSON.stringify(body) });

/** The path of the page for cancelling, from the link Core gives. Only its token is used, never its address. */
export function cancelPathFrom(managementUrl: string | null | undefined, helper: boolean): string | null {
  const token = managementUrl?.match(/#token=([\w-]{43})$/)?.[1];
  return token ? `/events/absagen${helper ? '?hilfe' : ''}#token=${token}` : null;
}

async function profileOf(astro: AstroGlobal): Promise<Visitor> {
  const session = readSession(astro.cookies);
  const profile = session ? await new Account(session).profile().catch(() => null) : null;
  return { firstName: profile?.firstName ?? '', lastName: profile?.lastName ?? '', email: profile?.email ?? '' };
}

/** What the form on the event page shows, after doing what the visitor sent. */
export async function signUp(astro: AstroGlobal, eventId: string, place: Place): Promise<SignupState> {
  const anonymous = place.anonymous && astro.url.searchParams.has('anonym');
  const state: SignupState = {
    place,
    anonymous,
    step: 'details',
    visitor: { firstName: '', lastName: '', email: '' },
    problem: null,
    cancelPath: null,
  };
  if (astro.request.method !== 'POST') return anonymous ? state : { ...state, visitor: await profileOf(astro) };

  const form = await astro.request.formData().catch(() => new FormData());
  const field = (name: string, length: number) =>
    String(form.get(name) ?? '')
      .trim()
      .slice(0, length);
  const visitor = { firstName: field('vorname', 100), lastName: field('nachname', 100), email: field('email', 254) };
  const fail = (step: SignupState['step'], status: number, problem: Text): SignupState => {
    astro.response.status = status;
    return { ...state, visitor, step, problem };
  };
  if (!limit().allow(clientOf(astro.request, astro.clientAddress))) return fail('details', 429, PROBLEMS.many);
  if (!anonymous && (!visitor.firstName || !visitor.lastName || !/^[^\s@]+@[^\s@]+$/.test(visitor.email)))
    return fail('details', 400, PROBLEMS.fields);

  const base = `/public/events/${eventId}`;
  const code = field('code', 20).replace(/\D/g, '');
  const sendsCode = !anonymous && !form.has('code');
  try {
    if (sendsCode) {
      const response = await json(`${base}/email-codes`, { email: visitor.email });
      if (response.ok) return { ...state, visitor, step: 'code' };
      if (response.status === 422) return fail('details', 400, PROBLEMS.fields);
      if (response.status === 429) return fail('details', 429, PROBLEMS.many);
      throw new CoreError(response.status, 'event email code');
    }
    if (!anonymous && code.length !== 6) return fail('code', 400, PROBLEMS.code);
    const details = anonymous ? { anonymous } : { anonymous, ...visitor, emailCode: code };
    const response = place.shiftId
      ? await json(`${base}/signups`, { shiftId: place.shiftId, requirementId: place.id, ...details })
      : await json(`${base}/attendance/${place.id}/registrations`, details);
    if (response.ok) {
      const { managementUrl } = (await response.json()) as { managementUrl?: string | null };
      forgetEvents();
      return { ...state, visitor, step: 'done', cancelPath: cancelPathFrom(managementUrl, !!place.shiftId) };
    }
    if (response.status === 422) return fail(anonymous ? 'details' : 'code', 400, PROBLEMS.code);
    if (response.status === 429) return fail(anonymous ? 'details' : 'code', 429, PROBLEMS.many);
    if (response.status === 409 || response.status === 404) {
      forgetEvents();
      return fail('details', 409, PROBLEMS.taken);
    }
    throw new CoreError(response.status, 'event sign-up');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return fail(sendsCode || anonymous ? 'details' : 'code', 503, PROBLEMS.away);
  }
}

/** Gives a place back. False if the link was used already or never existed. */
export async function cancelPlace(token: string, helper: boolean): Promise<boolean> {
  const headers = { 'x-event-signup-token': token };
  const known = (response: Response) => {
    if (response.ok) {
      forgetEvents();
      return true;
    }
    if ([400, 401, 404, 409, 422].includes(response.status)) return false;
    throw new CoreError(response.status, 'event cancellation');
  };
  if (!helper) {
    return known(await call('/public/event-registrations/current/cancel', { method: 'POST', headers }));
  }
  const current = await call('/public/event-signups/current', { headers });
  if (!known(current)) return false;
  const { version, status } = (await current.json()) as { version: number; status: string };
  if (status === 'cancelled') return false;
  const body = JSON.stringify({ expectedVersion: version });
  return known(await call('/public/event-signups/current/cancel', { method: 'POST', headers, body }));
}
