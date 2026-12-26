import type { Database } from 'bun:sqlite';

/** The list that the website searches: a line for each entry with its key, slug, parts of speech and other names. */
export function wordList(db: Database): string {
  return db
    .query<{ line: string }, []>(
      `SELECT concat_ws(char(9), entries.key, slug,
                (SELECT group_concat(ifnull(value ->> 'partOfSpeech', ''), '|' ORDER BY id)
                 FROM json_each(data, '$.homographs')),
                group_concat(aliases.normalized_key, char(9))
                  FILTER (WHERE aliases.normalized_key <> entries.normalized_key)) AS line
       FROM entries JOIN aliases USING (key)
       GROUP BY entries.key`
    )
    .all()
    .map(({ line }) => line)
    .join('\n');
}
