import type { Database } from 'bun:sqlite';

/** The start of each meaning, with the slug of a word if it only says that it is a form of that, unlike "went". */
const MEANINGS =
  /"kind":"definition","html":"(?:<span class=\\"pos\\">[^<]+<\/span>[^<]* of <a class=\\"er\\" href=\\"\/entry\/([^#"\\]+)[^>]*>[^<]*<\/a>(?!;))?/g;

/** The slug of the word that an entry is a form of, if it has at most one other meaning. */
function mainWord({ data }: { data: string }): string | undefined {
  const [word, ...others] = Array.from(data.matchAll(MEANINGS), ([, word]) => word);
  return others.length > 1 ? undefined : word;
}

/**
 * The list that the website searches: a line for each entry with its key, its slug if the key doesn't
 * give it, its parts of speech, the logarithm of the number of entries that use it, and its other
 * names. "Man" has "men" among them, though that has an entry too. A name with hyphens is left out if
 * the entry has it without them too.
 */
export function wordList(db: Database): string {
  const rows = db
    .query<{ slug: string; name: string; data: string; line: string }, []>(
      `SELECT slug, entries.normalized_key AS name, data,
              concat_ws(char(9), entries.key, iif(slug = replace(lower(entries.key), ' ', '_'), '', slug),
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
    .all();
  const forms = Map.groupBy(rows, mainWord);
  return rows
    .map(({ slug, line }) => [line, ...(forms.get(slug) ?? []).map(({ name }) => name)].join('\t'))
    .join('\n');
}
