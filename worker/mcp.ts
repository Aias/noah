import { requireMcpAuth } from '@better-auth/mcp';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { env } from 'cloudflare:workers';
import * as z from 'zod';
import { auth, MCP_ADDRESS } from './auth';
import { BookmarkChanges, changeBookmarks, listBookmarks } from './bookmarks';
import { describe, readEntry, words } from './entries';

const answer = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value) }],
});

function serverFor(reader: string): McpServer {
  const server = new McpServer({ name: 'noah', title: 'Webster’s 1913', version: '1.0.0' });
  const readOnly = { annotations: { readOnlyHint: true } };
  server.registerTool(
    'look_up_word',
    {
      description:
        'Reads the entry for a word in Webster’s Revised Unabridged Dictionary of 1913. A plural or a tense finds its entry. The answer has a part for each headword of the entry, such as the noun and the verb, with its synonyms and opposites. A headword that has no synonyms may have related words instead.',
      inputSchema: z.object({ word: z.string() }),
      ...readOnly,
    },
    async ({ word }) =>
      answer((await readEntry(word)) ?? `The dictionary has no entry for ${word}.`)
  );
  server.registerTool(
    'search_words',
    {
      description: 'Finds the words in the dictionary that start with a text, or nearly do.',
      inputSchema: z.object({ text: z.string() }),
      ...readOnly,
    },
    ({ text }) => answer(words.search(text).map((entry) => describe(entry)))
  );
  server.registerTool(
    'list_bookmarks',
    { description: 'Lists the words that the reader has bookmarked.', ...readOnly },
    async () => answer(await listBookmarks(reader))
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
  const consent = await env.DB.prepare(
    'SELECT 1 FROM oauthConsent WHERE userId = ? AND clientId = ?'
  )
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
