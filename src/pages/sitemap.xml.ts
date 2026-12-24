import type { APIRoute } from 'astro';
import { config } from '../lib/config';
import { loadDevices, loadEvents, loadNews, orNull, PAGE_SIZE } from '../lib/core/public';
import { href } from '../lib/routes';

export const GET: APIRoute = async () => {
  const [devices, first, coming, past] = await Promise.all([
    orNull(loadDevices()),
    orNull(loadNews()),
    orNull(loadEvents('upcoming')),
    orNull(loadEvents('past')),
  ]);
  const pages = Math.min(20, Math.ceil((first?.total ?? 0) / PAGE_SIZE));
  const more = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => orNull(loadNews(i + 2))));
  const posts = [first, ...more].flatMap((news) => news?.posts ?? []);
  const paths = [
    ...['/', '/kalender', '/events', '/geraete', '/material', '/aktuelles', '/mitmachen'],
    ...(devices ?? []).map((device) => `/geraete/${device.slug}`),
    ...[...(coming ?? []), ...(past ?? [])].map((event) => `/events/${event.publicId}`),
    ...posts.map((post) => `/aktuelles/${post.slug}`),
  ];
  const urls = paths
    .flatMap((path) => [path, href('en', path)])
    .map((path) => `<url><loc>${config.websiteUrl}${path}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  );
};
