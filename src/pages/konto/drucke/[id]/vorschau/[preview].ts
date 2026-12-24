import type { APIRoute } from 'astro';
import { isId, sendFile } from '../../../../../lib/account/client';

export const GET: APIRoute = (context) => {
  const { id, preview } = context.params;
  if (!isId(id) || !isId(preview)) return new Response(null, { status: 404 });
  return sendFile(context, `/print-pages/${id}/previews/${preview}/content`);
};
