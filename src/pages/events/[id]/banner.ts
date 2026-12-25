import type { APIRoute } from 'astro';
import { passFile } from '../../../lib/core/files';
import { isEventId } from '../../../lib/core/public';

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** The picture of an event, for its page or with `?place=overview` for the overview. It can change under the same address, so browsers keep it only for a while. */
export const GET: APIRoute = ({ params, request, url }) =>
  isEventId(params.id)
    ? passFile(
        `/public/events/${params.id}/banner${url.searchParams.get('place') === 'overview' ? '?place=overview' : ''}`,
        request,
        { types: TYPES, maxAge: 300 },
      )
    : new Response(null, { status: 404 });
