import { gzipSync } from 'node:zlib';
import type { APIRoute } from 'astro';
import { patternTile } from '../../lib/pattern';

/** The picture of posts without their own, such as /muster/uv-ffd76a.svg. */
export const GET: APIRoute = ({ params, request }) => {
  const [, model, hex] = (params.name ?? '').match(/^([a-z0-9]+)-([0-9a-f]{6})$/) ?? [];
  const svg = model && hex && patternTile(model, `#${hex}`);
  if (!svg) return new Response(null, { status: 404 });
  const packed = /\bgzip\b/.test(request.headers.get('accept-encoding') ?? '');
  return new Response(packed ? new Uint8Array(gzipSync(svg)) : svg, {
    headers: {
      'content-type': 'image/svg+xml',
      'cache-control': 'public, max-age=86400',
      vary: 'accept-encoding',
      ...(packed ? { 'content-encoding': 'gzip' } : {}),
    },
  });
};
