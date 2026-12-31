// Taking and giving back a place at an event: with the visitor's account, or with a code that Core mails.
import type { AstroGlobal } from 'astro';
import { Account, isId, signInWithEventCode } from './account/client';
import { dropSession, readSession } from './account/cookie';
import { clientOf, Limit } from './account/limit';
import type { EventSignup } from './account/types';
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
  /** Signed in: the place is taken with the account, without a code */
  account: boolean;
  /** The code from the mail has just signed the visitor in */
  signedIn: boolean;
  visitor: Visitor;
  problem: Text | null;
  /** Path of the private link to cancel, with the token behind the # */
  cancelPath: string | null;
  /** Core mailed the link too */
  mailed: boolean;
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
  signedOut: {
    de: 'Du bist nicht mehr angemeldet. Melde dich neu an, oder trag hier deinen Namen ein.',
    en: 'You are no longer signed in. Sign in again, or enter your name here.',
  },
  own: { de: 'Hier bist du schon dabei.', en: 'You already have this place.' },
  full: { de: 'Dieser Platz ist leider nicht mehr frei.', en: 'Sorry, this place is no longer free.' },
  clash: {
    de: 'Du hast zur selben Zeit schon eine andere Schicht.',
    en: 'You already have another shift at the same time.',
  },
  training: {
    de: 'Dafür brauchst du zuerst eine Einschulung. Frag uns bei einem Open Day danach.',
    en: 'You need a training for this first. Ask us about it at an Open Day.',
  },
  closed: { de: 'Hier kannst du dich gerade nicht anmelden.', en: 'You can’t sign up here right now.' },
  fixed: {
    de: 'Das kannst du nicht mehr selbst absagen. Schreib uns bitte.',
    en: 'You can no longer cancel this yourself. Please write to us.',
  },
} satisfies Record<string, Text>;
/** Why Core refuses a sign-up with an account */
const REFUSALS: Record<string, Text> = {
  already_registered: PROBLEMS.own,
  already_assigned: PROBLEMS.own,
  registration_full: PROBLEMS.full,
  requirement_full: PROBLEMS.full,
  assignment_conflict: PROBLEMS.clash,
  training_missing: PROBLEMS.training,
};
/** The visitor has this place already */
const OWN = ['already_registered', 'already_assigned'];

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

/** The visitor's own sign-ups. Null when nobody is signed in or Core does not offer this yet. */
export async function ownSignups(astro: AstroGlobal): Promise<EventSignup[] | null> {
  const session = readSession(astro.cookies);
  if (!session) return null;
  try {
    return await new Account(session).eventSignups();
  } catch (error) {
    if (error instanceof CoreError && error.status === 401) dropSession(astro.cookies);
    else console.error(error instanceof Error ? error.message : error);
    return null;
  }
}

/** Cancels one of the visitor's own sign-ups. Gives the problem if that did not work. */
export async function cancelOwn(astro: AstroGlobal, id: string): Promise<Text | null> {
  const session = readSession(astro.cookies);
  if (!session) return PROBLEMS.signedOut;
  if (!isId(id)) return null;
  try {
    const response = await new Account(session).cancelSignup(id);
    forgetEvents();
    // Not found means that it is cancelled already.
    if (response.ok || response.status === 404) return null;
    if (response.status === 401) return PROBLEMS.signedOut;
    if (response.status === 409) return PROBLEMS.fixed;
    throw new CoreError(response.status, 'event cancellation');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return PROBLEMS.away;
  }
}

/** What the form on the event page shows, after doing what the visitor sent. */
export async function signUp(
  astro: AstroGlobal,
  eventId: string,
  place: Place,
  { account, form }: { account: boolean; form: FormData | null },
): Promise<SignupState> {
  const anonymous = !account && place.anonymous && astro.url.searchParams.has('anonym');
  const state: SignupState = {
    place,
    anonymous,
    account,
    signedIn: false,
    step: 'details',
    visitor: { firstName: '', lastName: '', email: '' },
    problem: null,
    cancelPath: null,
    mailed: false,
  };
  if (!form) return anonymous ? state : { ...state, visitor: await profileOf(astro) };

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
  if (account) return takeWithAccount(astro, eventId, { ...state, visitor: await profileOf(astro) });
  // The session ended while the page was open.
  if (form.has('konto')) return fail('details', 401, PROBLEMS.signedOut);
  if (!anonymous && (!visitor.firstName || !visitor.lastName || !/^[^\s@]+@[^\s@]+$/.test(visitor.email)))
    return fail('details', 400, PROBLEMS.fields);

  const base = `/public/events/${eventId}`;
  // The mails of Core come in the language of the page.
  const language = `?language=${astro.locals.lang}`;
  const code = field('code', 20).replace(/\D/g, '');
  const sendsCode = !anonymous && !form.has('code');
  try {
    if (sendsCode) {
      const response = await json(`${base}/email-codes${language}`, { email: visitor.email });
      if (response.ok) return { ...state, visitor, step: 'code' };
      if (response.status === 422) return fail('details', 400, PROBLEMS.fields);
      if (response.status === 429) return fail('details', 429, PROBLEMS.many);
      throw new CoreError(response.status, 'event email code');
    }
    if (!anonymous && code.length !== 6) return fail('code', 400, PROBLEMS.code);
    if (!anonymous) {
      const signIn = await signInWithEventCode(astro.cookies, eventId, visitor.email, code);
      if (signIn === 'wrong') return fail('code', 400, PROBLEMS.code);
      if (signIn === 'many') return fail('code', 429, PROBLEMS.many);
      if (signIn === 'signed-in') {
        // The name of the account counts, not the one in the form.
        const signedIn = { ...state, account: true, signedIn: true, visitor: await profileOf(astro) };
        return takeWithAccount(astro, eventId, signedIn);
      }
    }
    const details = anonymous ? { anonymous } : { anonymous, ...visitor, emailCode: code };
    const response = place.shiftId
      ? await json(`${base}/signups${language}`, { shiftId: place.shiftId, requirementId: place.id, ...details })
      : await json(`${base}/attendance/${place.id}/registrations${language}`, details);
    if (response.ok) {
      // An older Core sends no confirmation.
      const { managementUrl, confirmationSent = false } = (await response.json()) as {
        managementUrl?: string | null;
        confirmationSent?: boolean;
      };
      forgetEvents();
      const cancelPath = cancelPathFrom(managementUrl, !!place.shiftId);
      return { ...state, visitor, step: 'done', cancelPath, mailed: confirmationSent };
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

async function takeWithAccount(astro: AstroGlobal, eventId: string, state: SignupState): Promise<SignupState> {
  const session = readSession(astro.cookies);
  let problem: Text = PROBLEMS.away;
  try {
    if (!session) return { ...state, account: false, problem: PROBLEMS.signedOut };
    const response = await new Account(session).signUp(eventId, state.place);
    forgetEvents();
    if (response.ok) return { ...state, step: 'done' };
    astro.response.status = response.status === 409 ? 409 : 503;
    if (response.status === 401) return { ...state, account: false, problem: PROBLEMS.signedOut };
    if (response.status === 409 || response.status === 404) {
      const { code = '' } = (await response.json().catch(() => ({}))) as { code?: string };
      // Taken earlier, maybe without the account: Core has just given that place to the account.
      if (state.signedIn && OWN.includes(code)) {
        astro.response.status = 200;
        return { ...state, step: 'done' };
      }
      problem = REFUSALS[code] ?? PROBLEMS.closed;
    } else console.error(`Core answered ${response.status} for an event sign-up with an account`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    astro.response.status = 503;
  }
  return { ...state, problem };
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
