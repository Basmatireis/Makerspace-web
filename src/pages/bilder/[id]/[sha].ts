import type { APIRoute } from 'astro';
import { config } from '../../../lib/config';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Passes an image of Core on. Its address changes with its content, so browsers keep it for a year. */
export const GET: APIRoute = async ({ params, request }) => {
  const { id = '', sha = '' } = params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[0-9a-f]{64}$/.test(sha)) return new Response(null, { status: 404 });
  const etag = `"${sha}"`;
  const headers = { 'cache-control': 'public, max-age=31536000, immutable', etag };
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  let answer: Response;
  try {
    answer = await fetch(`${config.coreUrl}/api/v1/public/website/images/${id}/${sha}`, { signal: request.signal });
  } catch {
    return new Response(null, { status: 503 });
  }
  const type = answer.headers.get('content-type')?.split(';')[0] ?? '';
  if (!answer.ok || !TYPES.includes(type)) {
    await answer.body?.cancel();
    return new Response(null, { status: answer.status === 404 ? 404 : 502 });
  }
  const length = answer.headers.get('content-length');
  return new Response(answer.body, {
    headers: { ...headers, 'content-type': type, ...(length ? { 'content-length': length } : {}) },
  });
};
