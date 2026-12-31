import { createHash } from 'node:crypto';
import type { APIRoute } from 'astro';
import { cardFor, cardVersion } from '../../lib/share/cards';
import type { Lang } from '../../lib/text';

const KEPT = 40;
/** The image of an event can change under the same address, so a picture is made again after a while. */
const KEPT_MS = 10 * 60_000;
const made = new Map<string, { picture: Promise<Buffer>; until: number }>();

/** The picture messengers show for a link, such as /vorschau/de/events/….jpg */
export const GET: APIRoute = async ({ params, request }) => {
  const [, lang, page] = (params.page ?? '').match(/^(de|en)(\/.+)$/) ?? [];
  const card = page && (await cardFor(page === '/start' ? '/' : page, lang as Lang));
  if (!card) return new Response(null, { status: 404 });

  const version = cardVersion(card);
  let entry = made.get(version);
  if (!entry || entry.until < Date.now()) {
    // The renderer is large, so it is loaded with the first picture.
    const picture = import('../../lib/share/picture').then(({ drawCard }) => drawCard(card));
    entry = { picture, until: Date.now() + KEPT_MS };
    made.delete(version);
    made.set(version, entry);
    if (made.size > KEPT) made.delete(made.keys().next().value!);
  }
  try {
    const picture = await entry.picture;
    const etag = `"${createHash('sha256').update(picture).digest('hex').slice(0, 20)}"`;
    const headers = { 'cache-control': 'public, max-age=3600', etag };
    if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
    return new Response(new Uint8Array(picture), { headers: { ...headers, 'content-type': 'image/jpeg' } });
  } catch (error) {
    if (made.get(version) === entry) made.delete(version);
    console.error(error instanceof Error ? error.message : error);
    return new Response(null, { status: 503 });
  }
};
