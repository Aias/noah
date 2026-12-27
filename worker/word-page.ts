import { env } from 'cloudflare:workers';
import { Hono } from 'hono';
import type { SearchResult, WordPage } from '../app/lib/types';
import { findEntry, readWordPage } from './entries';
import { drawSharePicture } from './share-picture';

const address = (slug: string) => `/entry/${encodeURIComponent(slug)}`;

/** Fills in the page that `app/entry/page.tsx` lays out. */
async function showWord({ key, slug, partsOfSpeech: [partOfSpeech] }: SearchResult) {
  const [layout, page] = await Promise.all([
    env.ASSETS.fetch(new URL('/entry', env.ORIGIN)),
    readWordPage(slug),
  ]);
  const url = env.ORIGIN + address(slug);
  const description = `${key}${partOfSpeech && ` (${partOfSpeech})`}: ${page.definition}`;
  const set = (name: string, value: string) => (element: Element) =>
    element.setAttribute(name, value);
  // Google finds the pages by these links. All the others open the dictionary, which is one page to it.
  const nameNeighbour = (neighbour: WordPage['next']) => (element: Element) =>
    neighbour ? element.setAttribute('href', address(neighbour.slug)) : element.setInnerContent('');
  const changes: Array<[string, (element: Element) => unknown]> = [
    ['script[src], body script, link[as=script]', (element) => element.remove()],
    ['title', (element) => element.prepend(`${key} – `)],
    [
      '[property="og:title"], [name="twitter:title"]',
      (element) => element.setAttribute('content', `${key} – ${element.getAttribute('content')}`),
    ],
    [
      '[name=description], [property="og:description"], [name="twitter:description"]',
      set('content', description),
    ],
    ['[rel=canonical]', set('href', url)],
    ['[property="og:url"]', set('content', url)],
    ['[property="og:image"], [name="twitter:image"]', set('content', `${url}/picture.png`)],
    ['[property="og:image:alt"], [name="twitter:image:alt"]', set('content', description)],
    ['article', (element) => element.setInnerContent(page.html, { html: true })],
    ['[data-open]', set('href', `/#${encodeURIComponent(slug)}`)],
    ['[rel=prev]', nameNeighbour(page.previous)],
    ['[rel=prev] span', (element) => element.setInnerContent(page.previous?.key ?? '')],
    ['[rel=next]', nameNeighbour(page.next)],
    ['[rel=next] span', (element) => element.setInnerContent(page.next?.key ?? '')],
  ];
  const rewriter = new HTMLRewriter();
  for (const [selector, change] of changes)
    rewriter.on(selector, {
      element(element) {
        change(element);
      },
    });
  const { body } = rewriter.transform(layout);
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export const wordPages = new Hono()
  .get('/', (context) => context.redirect('/', 301))
  .get('/:word/picture.png', async (context) => {
    const entry = findEntry(context.req.param('word'));
    return entry ? drawSharePicture(entry, await readWordPage(entry.slug)) : context.notFound();
  })
  .get('/:word', (context) => {
    const word = context.req.param('word');
    const entry = findEntry(word);
    if (!entry) return env.ASSETS.fetch(context.req.raw);
    return entry.slug === word ? showWord(entry) : context.redirect(address(entry.slug), 301);
  })
  .get('/*', ({ req }) => env.ASSETS.fetch(req.raw));
