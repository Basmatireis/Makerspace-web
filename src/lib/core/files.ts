import { config } from '../config';

/** Hands a public file from Core on, so visitors' browsers never talk to Core themselves. */
export async function passFile(
  path: string,
  request: Request,
  { types, download = false, maxAge }: { types?: string[]; download?: boolean; maxAge: number },
): Promise<Response> {
  let answer: Response;
  try {
    answer = await fetch(`${config.coreUrl}/api/v1${path}`, { signal: request.signal });
  } catch {
    return new Response(null, { status: 503 });
  }
  const type = answer.headers.get('content-type')?.split(';')[0] ?? '';
  if (!answer.ok || (types && !types.includes(type))) {
    await answer.body?.cancel();
    return new Response(null, { status: answer.status === 404 ? 404 : 502 });
  }
  const headers = new Headers({ 'cache-control': `public, max-age=${maxAge}` });
  headers.set('content-type', download ? 'application/octet-stream' : type);
  const length = answer.headers.get('content-length');
  if (length && !answer.headers.has('content-encoding')) headers.set('content-length', length);
  if (download) {
    const given = answer.headers.get('content-disposition') ?? '';
    headers.set('content-disposition', /^attachment/i.test(given) ? given : 'attachment');
  }
  return new Response(answer.body, { headers });
}
