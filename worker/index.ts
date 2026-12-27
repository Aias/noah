import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { accepts } from 'hono/accepts';
import { defineMiddleware } from 'hono/handler';
import { HTTPException } from 'hono/http-exception';
import * as z from 'zod';
import { auth } from './auth';
import { BookmarkChanges, changeBookmarks, listBookmarks } from './bookmarks';
import { describe, readEntry, words } from './entries';
import { handleMcp } from './mcp';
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
  .use('/api/*', signedIn)
  .get('/api/bookmarks', async (context) => {
    const bookmarks = await listBookmarks(context.get('reader'));
    const type = accepts(context, {
      header: 'Accept',
      supports: ['application/json', 'text/plain'],
      default: 'application/json',
    });
    return type === 'text/plain'
      ? context.text(Array.from(new Set(bookmarks.map(({ word }) => `${word}\n`))).join(''))
      : context.json(bookmarks);
  })
  .patch('/api/bookmarks', zValidator('json', BookmarkChanges, refuse), async (context) =>
    context.json(await changeBookmarks(context.get('reader'), context.req.valid('json')))
  )
  .get('/api/entries/:word', async (context) => {
    const entry = await readEntry(context.req.param('word'));
    if (!entry) throw new HTTPException(404, { message: 'No entry for this word.' });
    return context.json(entry);
  })
  .get('/api/search', zValidator('query', z.object({ q: z.string().min(1) }), refuse), (context) =>
    context.json(words.search(context.req.valid('query').q).map((entry) => describe(entry)))
  );

export default app;
