import type { APIRoute } from 'astro';
import { finishSignIn } from '../../lib/account/client';
import { readRequest, readSession, takeReturn } from '../../lib/account/cookie';
import { href } from '../../lib/routes';

/** The page that waits asks here. 200 with the way on once the link was confirmed, 204 until then, 410 when it is too late. */
export const POST: APIRoute = async ({ cookies, locals }) => {
  // Another tab may have been faster.
  if (!readSession(cookies)) {
    if (!readRequest(cookies)) return new Response(null, { status: 410 });
    if (!(await finishSignIn(cookies))) return new Response(null, { status: 204 });
  }
  return Response.json({ to: href(locals.lang, takeReturn(cookies)) });
};
