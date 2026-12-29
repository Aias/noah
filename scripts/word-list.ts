import type { Database } from 'bun:sqlite';

/**
 * The list that the website searches: a line for each entry with its key, its slug if the key doesn't
 * give it, its parts of speech, the logarithm of the number of entries that use it, and its other
 * names. A name with hyphens is left out if the entry has it without them too.
 */
export function wordList(db: Database): string {
  return db
    .query<{ line: string }, []>(
      `SELECT concat_ws(char(9), entries.key, iif(slug = replace(lower(entries.key), ' ', '_'), '', slug),
                (SELECT group_concat(ifnull(value ->> 'partOfSpeech', ''), '|' ORDER BY id)
                 FROM json_each(data, '$.homographs')),
                CAST(round(log2(1 + uses)) AS INTEGER),
                group_concat(names.normalized_key, char(9))
                  FILTER (WHERE names.normalized_key <> entries.normalized_key
                    AND (names.normalized_key NOT LIKE '%-%' OR NOT EXISTS (
                      SELECT 1 FROM aliases
                      WHERE normalized_key = replace(names.normalized_key, '-', '')
                        AND key = names.key)))) AS line
       FROM entries JOIN aliases AS names USING (key)
       GROUP BY entries.key`
    )
    .all()
    .map(({ line }) => line)
    .join('\n');
}
