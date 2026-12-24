import type { APIRoute } from 'astro';
import { Account } from '../../lib/account/client';
import { dropSession, readSession } from '../../lib/account/cookie';
import { href } from '../../lib/routes';

export const POST: APIRoute = async (context) => {
  const session = readSession(context.cookies);
  // The browser forgets the session in any case; Core ends it by itself later if it cannot be reached now.
  if (session) await new Account(session).signOut().catch((error: Error) => console.error(error.message));
  dropSession(context.cookies);
  return context.redirect(href(context.locals.lang, '/'), 303);
};
