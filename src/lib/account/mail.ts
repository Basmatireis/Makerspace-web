import type { APIRoute } from 'astro';
import { href } from '../routes';

/** Links in mails from Core have no language. This goes to the page in the language of the browser; a #token stays. */
export const fromMail =
  (path: (params: Record<string, string | undefined>) => string): APIRoute =>
  (context) => {
    const accepted = context.request.headers.get('accept-language') ?? 'de';
    return context.redirect(href(/^\s*de/i.test(accepted) ? 'de' : 'en', path(context.params)), 302);
  };
