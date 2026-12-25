import { defineMiddleware } from 'astro:middleware';
import { config } from './lib/config';
import { tellPlaces } from './lib/core/places';
import { parsePath } from './lib/routes';

// This file is loaded with the first request, which is the health check of the container.
tellPlaces();

const HEADERS: Record<string, string> = {
  'content-security-policy': [
    "default-src 'none'",
    "script-src 'self'",
    // Widths and colours from data are style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "media-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'cross-origin-opener-policy': 'same-origin',
};

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url } = context;
  const writes = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  if (writes && request.headers.get('origin') !== new URL(config.websiteUrl).origin)
    return new Response('Forbidden', { status: 403 });

  const route = parsePath(url.pathname);
  context.locals.lang = route?.lang ?? 'en';
  context.locals.asked ??= context.locals.lang;
  context.locals.path = route?.path ?? '/404';
  // /en/calendar and /kalender are the same page file; the language is in locals.
  const translated = !route || route.path !== (url.pathname.replace(/\/+$/, '') || '/');
  const response = translated ? await next(context.locals.path + url.search) : await next();

  for (const [name, value] of Object.entries(HEADERS))
    if (!response.headers.has(name)) response.headers.set(name, value);
  if (config.websiteUrl.startsWith('https:')) response.headers.set('strict-transport-security', 'max-age=31536000');
  if (!response.headers.has('cache-control')) response.headers.set('cache-control', 'private, no-cache');
  return response;
});
