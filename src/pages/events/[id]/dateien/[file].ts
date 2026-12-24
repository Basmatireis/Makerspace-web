import type { APIRoute } from 'astro';
import { isId } from '../../../../lib/account/client';
import { passFile } from '../../../../lib/core/files';
import { isEventId } from '../../../../lib/core/public';

/** A file of an event, always as a download: it comes from outside this website. */
export const GET: APIRoute = ({ params, request }) =>
  isEventId(params.id) && isId(params.file)
    ? passFile(`/public/events/${params.id}/files/${params.file}`, request, { download: true, maxAge: 60 })
    : new Response(null, { status: 404 });
