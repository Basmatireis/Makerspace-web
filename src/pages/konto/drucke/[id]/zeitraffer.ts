import type { APIRoute } from 'astro';
import { isId, sendFile } from '../../../../lib/account/client';

export const GET: APIRoute = (context) => {
  const { id } = context.params;
  if (!isId(id)) return new Response(null, { status: 404 });
  return sendFile(context, `/print-pages/${id}/timelapse/content`);
};
