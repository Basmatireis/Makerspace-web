import type { APIRoute } from 'astro';
import { passFile } from '../../../lib/core/files';
import { isEventId } from '../../../lib/core/public';

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** The picture of an event. It can change under the same address, so browsers keep it only for a while. */
export const GET: APIRoute = ({ params, request }) =>
  isEventId(params.id)
    ? passFile(`/public/events/${params.id}/banner`, request, { types: TYPES, maxAge: 300 })
    : new Response(null, { status: 404 });
