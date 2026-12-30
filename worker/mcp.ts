import { requireMcpAuth } from '@better-auth/mcp';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';
import { version } from '../package.json';
import { auth, MCP_ADDRESS } from './auth';
import { BookmarkChanges, changeBookmarks, listBookmarks } from './bookmarks';
import { database } from './database';
import { describe, ListParts, lookUpWords, Parts, words, Words } from './entries';
import { Description, NearestLimit, searchMeanings } from './meanings';
import { findQuotations, Limit, searchPictures, searchText, TextPart } from './search';

const answer = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value) }],
});

function serverFor(reader: string): McpServer {
  const server = new McpServer({ name: 'noah', title: 'Webster’s 1913', version });
  const readOnly = { annotations: { readOnlyHint: true } };
  server.registerTool(
    'look_up_words',
    {
      description:
        'Looks up words in Webster’s Revised Unabridged Dictionary of 1913, for their definitions, illustrations, synonyms and opposites. The answer has each headword of an entry, such as the noun and the verb, by itself. A headword that has no synonyms may have related words instead. “unknown” lists the words that the dictionary doesn’t have.',
      inputSchema: z.object({ words: Words, include: Parts }),
      ...readOnly,
    },
    async ({ words, include }) => answer(await lookUpWords(words, include))
  );
  server.registerTool(
    'search_words',
    {
      description:
        'Finds the words in the dictionary that start with a text, or nearly do. For a text in quotation marks, it finds those that contain it as it is.',
      inputSchema: z.object({ text: z.string() }),
      ...readOnly,
    },
    ({ text }) =>
      answer(
        words()
          .search(text)
          .map((entry) => describe(entry))
      )
  );
  server.registerTool(
    'search_text',
    {
      description:
        'Finds the headwords whose entries contain all of some words, in any form, the best first. Words in quotation marks are only found as they are and in their order. It can find the words that come from Icelandic, or those that mention weaving. When no entry contains a word, “missing” is that word, “shown” is the one searched for in its place, and “similar” lists others to try. “common” is a text of words that are in too many entries to search for.',
      inputSchema: z.object({ text: z.string(), part: TextPart, include: ListParts, limit: Limit }),
      ...readOnly,
    },
    async ({ text, part, include, limit }) => answer(await searchText(text, part, include, limit))
  );
  server.registerTool(
    'search_meanings',
    {
      description:
        'Finds the headwords whose definitions fit a description or a word, such as “someone who talks too much” or “beekeeping”, even if they use other words. The best is first, with the definition that fits. When none fits, “fits” is false and the headwords are only the closest.',
      inputSchema: z.object({ text: Description, limit: NearestLimit }),
      ...readOnly,
    },
    async ({ text, limit }) => answer(await searchMeanings(text, limit))
  );
  server.registerTool(
    'search_illustrations',
    {
      description:
        'Finds the illustrations of the dictionary by words in their headwords, captions, descriptions and subjects, in any form, the best first, such as “ships” or “deer antlers”. Words in quotation marks are only found as they are and in their order.',
      inputSchema: z.object({ text: z.string(), limit: Limit }),
      ...readOnly,
    },
    async ({ text, limit }) => answer(await searchPictures(text, limit))
  );
  server.registerTool(
    'find_quotations',
    {
      description:
        'Finds the definitions that quote an author, such as “Milton” or “Bible”. Of several authors with a name it takes the one quoted most, and “others” lists the rest.',
      inputSchema: z.object({
        author: z.string(),
        text: z.string().default('').describe('Words that the definition or quotation contains.'),
        limit: Limit,
      }),
      ...readOnly,
    },
    async ({ author, text, limit }) =>
      answer(
        (await findQuotations(author, text, limit)) ?? `The dictionary doesn’t quote ${author}.`
      )
  );
  server.registerTool(
    'list_bookmarks',
    {
      description: 'Lists the words that the reader has bookmarked.',
      inputSchema: z.object({ include: ListParts }),
      ...readOnly,
    },
    async ({ include }) => answer(await listBookmarks(reader, include))
  );
  server.registerTool(
    'change_bookmarks',
    {
      description: 'Bookmarks words for the reader, or removes their bookmarks.',
      inputSchema: BookmarkChanges,
    },
    async (changes) => answer(await changeBookmarks(reader, changes))
  );
  return server;
}

/** Whether the reader still allows the app, whose token outlasts a disconnection. */
async function isConnected(reader: string, app: unknown): Promise<boolean> {
  const consent = await database()
    .prepare('SELECT 1 FROM oauthConsent WHERE userId = ? AND clientId = ?')
    .bind(reader, app)
    .first();
  return consent !== null;
}

export const handleMcp = requireMcpAuth(
  auth,
  async (request, { sub, azp }) => {
    if (!sub || !(await isConnected(sub, azp))) return new Response(null, { status: 403 });
    return createMcpHandler(() => serverFor(sub)).fetch(request);
  },
  { resource: MCP_ADDRESS, requiredScopes: ['bookmarks'] }
);
