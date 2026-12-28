import * as z from 'zod';
import { database } from './database';
import { findHeadword, readHeadwords } from './entries';

const wordsTo = (change: string) =>
  z
    .array(z.string())
    .default([])
    .describe(
      `Words to ${change}. A plural or a tense finds its entry. A word alone means the first headword of the entry, and an id such as “fool/2” means a later one.`
    );

export const BookmarkChanges = z.object({
  add: wordsTo('bookmark'),
  remove: wordsTo('remove from the bookmarks'),
});

export const BookmarkParts = z
  .array(z.enum(['definition']))
  .default([])
  .describe('Use “definition” to add the start of each word’s meaning, in about 200 characters.');

export async function listBookmarks(reader: string, include: z.output<typeof BookmarkParts>) {
  const { results } = await database()
    .prepare('SELECT headword FROM bookmarks WHERE user_id = ? ORDER BY headword')
    .bind(reader)
    .all<{ headword: string }>();
  const bookmarks = results.flatMap(({ headword }) => {
    const found = findHeadword(headword);
    return found?.id === headword ? found : [];
  });
  return include.length ? readHeadwords(bookmarks, include) : bookmarks;
}

export async function changeBookmarks(
  reader: string,
  { add, remove }: z.output<typeof BookmarkChanges>
) {
  const ids = (list: string[]) =>
    JSON.stringify(list.flatMap((word) => findHeadword(word)?.id ?? []));
  const [added, removed] = await database().batch([
    database()
      .prepare('INSERT OR IGNORE INTO bookmarks SELECT ?, value FROM json_each(?)')
      .bind(reader, ids(add)),
    database()
      .prepare(
        'DELETE FROM bookmarks WHERE user_id = ? AND headword IN (SELECT value FROM json_each(?))'
      )
      .bind(reader, ids(remove)),
  ]);
  return {
    added: added.meta.changes,
    removed: removed.meta.changes,
    unknown: [...add, ...remove].filter((word) => !findHeadword(word)),
  };
}
