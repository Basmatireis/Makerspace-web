import type { APIContext, AstroGlobal } from 'astro';
import { call } from '../core/call';
import { CoreError } from '../core/public';
import { href } from '../routes';
import { dropSession, isAccountPath, readSession, rememberReturn } from './cookie';
import type {
  Costs,
  EventSignup,
  JobDetail,
  JobList,
  NotificationSettings,
  Print,
  Profile,
  WebsiteSession,
} from './types';

type Context = APIContext | AstroGlobal;

/** Asks Core to mail a link. Core answers the same whether there is an account or not. */
export async function requestLink(email: string): Promise<void> {
  const response = await call('/website-account/sign-in-links', { method: 'POST', body: JSON.stringify({ email }) });
  if (!response.ok) throw new CoreError(response.status, '/website-account/sign-in-links');
}

/** Null if the link was used already, is too old or never existed. */
export async function createSession(token: string): Promise<WebsiteSession | null> {
  const response = await call('/website-account/sessions', { method: 'POST', body: JSON.stringify({ token }) });
  if (response.status === 401 || response.status === 400) return null;
  if (!response.ok) throw new CoreError(response.status, '/website-account/sessions');
  return (await response.json()) as WebsiteSession;
}

export class Account {
  constructor(private readonly session: string) {}

  private async json<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await call(path, { ...init, session: this.session });
    if (!response.ok) throw new CoreError(response.status, path.replace(/[0-9a-f-]{36}/g, ':id'));
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  profile = () => this.json<Profile>('/website-account/profile');
  jobs = (limit: number, offset = 0) => this.json<JobList>(`/website-account/jobs?limit=${limit}&offset=${offset}`);
  job = (id: string) => this.json<JobDetail>(`/website-account/jobs/${id}`);
  costs = () => this.json<Costs>('/website-account/costs');
  print = (runId: string) => this.json<Print>(`/print-pages/${runId}`);
  /** What the visitor signed up for and is not over yet. Null with a version of Core that does not know this. */
  eventSignups = async (): Promise<EventSignup[] | null> => {
    try {
      return (await this.json<{ upcoming: EventSignup[] }>('/website-account/event-signups')).upcoming;
    } catch (error) {
      if (error instanceof CoreError && error.status === 401) throw error;
      if (!(error instanceof CoreError && error.status === 404))
        console.error(error instanceof Error ? error.message : error);
      return null;
    }
  };
  /** These two hand on the answer of Core, because its refusals are shown to the visitor. */
  signUp = (eventId: string, place: { id: string; shiftId: string | null }) =>
    call(`/website-account/events/${eventId}/${place.shiftId ? 'signups' : `attendance/${place.id}/registrations`}`, {
      method: 'POST',
      session: this.session,
      body: place.shiftId ? JSON.stringify({ shiftId: place.shiftId, requirementId: place.id }) : undefined,
    });
  cancelSignup = (id: string) =>
    call(`/website-account/event-signups/${id}/cancel`, { method: 'POST', session: this.session });
  settings = () => this.json<NotificationSettings>('/me/notifications/settings');
  setRule = (ruleId: string, channels: { inApp: boolean; email: boolean }) =>
    this.json<void>(`/me/notifications/rules/${ruleId}/preference`, { method: 'PUT', body: JSON.stringify(channels) });
  setConsents = (answers: { categoryId: string; granted: boolean }[]) =>
    this.json<void>('/me/notifications/consents', {
      method: 'PUT',
      body: JSON.stringify({ answers, place: 'website' }),
    });
  signOut = () => this.json<void>('/auth/logout', { method: 'POST' });

  /** A file of a print as Core sends it. Videos may take long, so only the visitor leaving ends the transfer. */
  file = (path: string, request: Request) => {
    const range = request.headers.get('range');
    return call(path, { session: this.session, signal: request.signal, headers: range ? { range } : {} });
  };
}

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isId = (value: string | undefined): value is string => !!value && ID.test(value);

/** Sends the visitor to the sign-in page and back here afterwards. */
export function toSignIn(context: Context, ended = false): Response {
  const { lang, path } = context.locals;
  if (ended) dropSession(context.cookies);
  if (isAccountPath(path)) rememberReturn(context.cookies, path);
  return context.redirect(href(lang, `/anmelden${ended ? '?abgelaufen' : ''}`), 303);
}

/**
 * Loads something for the signed-in visitor. Gives a Response instead where the page cannot be shown:
 * no session, session ended (401) or not theirs (404).
 */
export async function forVisitor<T>(context: Context, load: (account: Account) => Promise<T>): Promise<T | Response> {
  const session = readSession(context.cookies);
  if (!session) return toSignIn(context, true);
  try {
    return await load(new Account(session));
  } catch (error) {
    if (!(error instanceof CoreError)) throw error;
    if (error.status === 401) return toSignIn(context, true);
    if (error.status === 404) return context.rewrite('/404');
    throw error;
  }
}

const PASSED = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'content-disposition', 'etag'];

/** Hands a file from Core on to the visitor, with parts of videos where Core supports them. */
export async function sendFile(context: APIContext, path: string): Promise<Response> {
  const session = readSession(context.cookies);
  if (!session) return new Response('Unauthorized', { status: 401 });
  const file = await new Account(session).file(path, context.request);
  if (![200, 206, 416].includes(file.status)) {
    await file.body?.cancel();
    return new Response(null, { status: [401, 404].includes(file.status) ? file.status : 502 });
  }
  const headers = new Headers({ 'cache-control': 'private, no-store' });
  for (const name of PASSED) if (file.headers.has(name)) headers.set(name, file.headers.get(name)!);
  return new Response(file.body, { status: file.status, headers });
}
