import type { APIRoute } from 'astro';
import { href } from '../routes';

/** Links in mails from Core lead here. This goes to the page in the language of the mail (`lang`), else of the browser; a #token stays. */
export const fromMail =
  (path: (params: Record<string, string | undefined>) => string): APIRoute =>
  (context) => {
    const wanted = context.url.searchParams.get('lang') ?? context.request.headers.get('accept-language') ?? 'de';
    return context.redirect(href(/^\s*de/i.test(wanted) ? 'de' : 'en', path(context.params)), 302);
  };
