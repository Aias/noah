import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { accepts } from 'hono/accepts';
import { defineMiddleware } from 'hono/handler';
import { HTTPException } from 'hono/http-exception';
import * as z from 'zod';
import { auth } from './auth';
import { BookmarkChanges, changeBookmarks, listBookmarks } from './bookmarks';
import { describe, ListParts, lookUpWords, Parts, words, Words } from './entries';
import { handleMcp } from './mcp';
import { Description, NearestLimit, searchMeanings } from './meanings';
import { findQuotations, Limit, searchPictures, searchText, TextPart } from './search';
import { wordPages } from './word-page';

/** The reader whose browser or API key sent the request. */
async function readerOf(headers: Headers): Promise<string | undefined> {
  const key = headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (key) return (await auth.api.verifyApiKey({ body: { key } })).key?.referenceId;
  return (await auth.api.getSession({ headers }))?.user.id;
}

const signedIn = defineMiddleware<{ Variables: { reader: string } }>(async (context, next) => {
  const reader = await readerOf(context.req.raw.headers);
  if (!reader)
    throw new HTTPException(401, {
      message: 'Send an API key, as in “Authorization: Bearer noah_…”.',
    });
  context.set('reader', reader);
  await next();
});

const refuse = (result: { success: true } | { success: false; error: z.core.$ZodError }) => {
  if (!result.success) throw new HTTPException(400, { message: z.prettifyError(result.error) });
};

/** Reads a list in an address, as in "azure,flies". */
const listed = <List extends z.ZodType>(list: List) =>
  z.preprocess((value) => (typeof value === 'string' ? value.split(',') : value), list);

const Query = z.string().min(1);

const app = new Hono()
  .onError((error, context) => {
    if (error instanceof HTTPException) return context.json({ error: error.message }, error.status);
    console.error(error);
    return context.json({ error: 'The server failed.' }, 500);
  })
  .notFound((context) => context.json({ error: 'No such address.' }, 404))
  .all('/api/auth/*', ({ req }) => auth.handler(req.raw))
  .get('/.well-known/*', ({ req }) => auth.handler(req.raw))
  .all('/mcp', ({ req }) => handleMcp(req.raw))
  .route('/entry', wordPages)
  // The website asks this for readers without an account.
  .get(
    '/api/meanings',
    zValidator('query', z.object({ q: Description, limit: NearestLimit }), refuse),
    async (context) => {
      const { q, limit } = context.req.valid('query');
      return context.json(await searchMeanings(q, limit));
    }
  )
  .use('/api/*', signedIn)
  .get(
    '/api/bookmarks',
    zValidator('query', z.object({ include: listed(ListParts) }), refuse),
    async (context) => {
      const { include } = context.req.valid('query');
      const bookmarks = await listBookmarks(context.get('reader'), include);
      const type = accepts(context, {
        header: 'Accept',
        supports: ['application/json', 'text/plain'],
        default: 'application/json',
      });
      return type === 'text/plain'
        ? context.text(Array.from(new Set(bookmarks.map(({ word }) => `${word}\n`))).join(''))
        : context.json(bookmarks);
    }
  )
  .patch('/api/bookmarks', zValidator('json', BookmarkChanges, refuse), async (context) =>
    context.json(await changeBookmarks(context.get('reader'), context.req.valid('json')))
  )
  .get(
    '/api/entries',
    zValidator('query', z.object({ words: listed(Words), include: listed(Parts) }), refuse),
    async (context) => {
      const { words, include } = context.req.valid('query');
      return context.json(await lookUpWords(words, include));
    }
  )
  .get(
    '/api/entries/:word{.+}',
    zValidator('query', z.object({ include: listed(Parts) }), refuse),
    async (context) => {
      const { include } = context.req.valid('query');
      const { headwords } = await lookUpWords([context.req.param('word')], include);
      if (!headwords.length) throw new HTTPException(404, { message: 'No entry for this word.' });
      return context.json(headwords);
    }
  )
  .get('/api/search', zValidator('query', z.object({ q: Query }), refuse), (context) =>
    context.json(
      words()
        .search(context.req.valid('query').q)
        .map((entry) => describe(entry))
    )
  )
  .get(
    '/api/text',
    zValidator(
      'query',
      z.object({ q: Query, part: TextPart, include: listed(ListParts), limit: Limit }),
      refuse
    ),
    async (context) => {
      const { q, part, include, limit } = context.req.valid('query');
      return context.json(await searchText(q, part, include, limit));
    }
  )
  .get(
    '/api/illustrations',
    zValidator('query', z.object({ q: Query, limit: Limit }), refuse),
    async (context) => {
      const { q, limit } = context.req.valid('query');
      return context.json(await searchPictures(q, limit));
    }
  )
  .get(
    '/api/quotations',
    zValidator(
      'query',
      z.object({ author: Query, q: z.string().default(''), limit: Limit }),
      refuse
    ),
    async (context) => {
      const { author, q, limit } = context.req.valid('query');
      const quotations = await findQuotations(author, q, limit);
      if (!quotations) throw new HTTPException(404, { message: 'No author with this name.' });
      return context.json(quotations);
    }
  );

export default app;
