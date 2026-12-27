import type { MetadataRoute } from 'next';
import { getSlugs } from './lib/db.server';
import { SITE } from './lib/site';

/** The most addresses that one sitemap may list. */
const LONGEST_SITEMAP = 50_000;

function getAddresses(): string[] {
  return ['/', '/pronunciation', ...getSlugs().map((slug) => `/entry/${encodeURIComponent(slug)}`)];
}

export function generateSitemaps(): Array<{ id: number }> {
  return Array.from({ length: Math.ceil(getAddresses().length / LONGEST_SITEMAP) }, (_, id) => ({
    id,
  }));
}

export default async function sitemap({
  id,
}: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const start = Number(await id) * LONGEST_SITEMAP;
  return getAddresses()
    .slice(start, start + LONGEST_SITEMAP)
    .map((address) => ({ url: SITE + address }));
}
