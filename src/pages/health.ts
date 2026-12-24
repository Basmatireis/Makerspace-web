import type { APIRoute } from 'astro';

/** For the container: this server answers. It says nothing about Core. */
export const GET: APIRoute = () => new Response('ok', { headers: { 'cache-control': 'no-store' } });
