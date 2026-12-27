import { SITE } from '~/lib/site';
import { generateSitemaps } from '~/sitemap';

export const dynamic = 'force-static';

/** Lists the sitemaps, so that a search engine needs only one address. */
export function GET(): Response {
  const sitemaps = generateSitemaps().map(
    ({ id }) => `<sitemap><loc>${SITE}/sitemap/${id}.xml</loc></sitemap>`
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemaps.join('')}</sitemapindex>`,
    { headers: { 'Content-Type': 'application/xml' } }
  );
}
