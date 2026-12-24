import { config } from '../config';

/** Calls Core as this website, for one visitor and not from the cache. The key and the session stay on this server. */
export async function call(path: string, init: RequestInit & { session?: string } = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (config.websiteKey) headers.set('x-website-key', config.websiteKey);
  if (init.session) headers.set('authorization', `Bearer ${init.session}`);
  if (init.body) headers.set('content-type', 'application/json');
  return fetch(`${config.coreUrl}/api/v1${path}`, {
    ...init,
    headers,
    redirect: 'error',
    signal: init.signal ?? AbortSignal.timeout(10_000),
  });
}
