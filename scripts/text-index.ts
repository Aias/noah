import type { Database } from 'bun:sqlite';
import { PARTS, partsOf, textOf, type Run } from '../app/(dictionary)/entry-parts';
import { BOLD, ENTRY, headwordId, isSection } from '../app/(dictionary)/format';
import { readFrontMatter } from '../app/lib/printed-blocks';
import { HEAVIEST, termsIn, writePosting, type IndexSummary } from '../app/lib/text-index';

/** Stems in more headwords than this are left out, as "of" and "the" are. */
const MOST_HEADWORDS = 25_000;
/** About how long a file is. */
const FILE_CHARACTERS = 40_000;
/** How much a word counts in each part of an entry. */
const WEIGHTS = { headword: 2, definition: 3, etymology: 1, quotation: 0.3, note: 0.6 };
/** About how many words the definitions of a headword have. */
const USUAL_LENGTH = 27;

/** The single words that the abbreviations in the front matter stand for. */
function abbreviations(): IndexSummary['abbreviations'] {
  const html = readFrontMatter()
    .flatMap(({ blocks }) => blocks.map((block) => block.html))
    .join('');
  const list: IndexSummary['abbreviations'] = {};
  for (const [, short, long] of html.matchAll(/<td><i>([^<]+)<\/i><\/td><td>([^<]+)<\/td>/g)) {
    const words = long
      .replace(/\.$/, '')
      .split(', ')
      .filter((word) => /^\p{L}+$/u.test(word))
      .flatMap((text) => Array.from(termsIn(text), ({ word }) => word));
    for (const [, letters] of short.matchAll(/(?:^|, )(\p{L}+)\.(?=,|$)/gu))
      if (words.length) list[letters] = Array.from(new Set([...(list[letters] ?? []), ...words]));
  }
  return list;
}

/** The text of every headword in the order of the list of words, which numbers them. */
export function* headwords(db: Database): Generator<{ id: string; key: string; text: string }> {
  const texts = new Map<string, string>();
  for (const { first, text } of db
    .query<{ first: string; text: string }, []>(
      'SELECT first, text FROM text_chunks JOIN text_files USING (file)'
    )
    .iterate()) {
    if (isSection(first)) continue;
    const [, ...parts] = text.split(ENTRY);
    for (let i = 0; i < parts.length; i += 2)
      for (const [place, line] of parts[i + 1].split('\n').entries())
        texts.set(headwordId(parts[i], place), line);
  }
  const entries = db.query<{ key: string; slug: string; headwords: number }, []>(
    "SELECT key, slug, json_array_length(data, '$.homographs') AS headwords FROM entries ORDER BY key"
  );
  for (const { key, slug, headwords } of entries.iterate())
    for (let place = 0; place < headwords; place++) {
      const id = headwordId(slug, place);
      yield { id, key, text: texts.get(id) ?? '' };
    }
}

/** The words of a headword and its other spellings, which are printed with hyphens between their syllables. */
function spellings(key: string, runs: ReadonlyArray<Run>): string {
  const printed = textOf(runs.filter(({ style }) => style & BOLD)).replaceAll('-', '');
  const words = Array.from(termsIn(`${key} ${printed}`), ({ word }) => word);
  return Array.from(new Set(words)).join(' ');
}

/** What a search knows before it reads any file, as JSON. */
export function indexSummary(db: Database): string {
  return db.query<{ summary: string }, []>('SELECT summary FROM text_index').get()?.summary ?? '';
}

/**
 * Writes the files that `TextIndex` searches: a line for each stem with the headwords that contain
 * it. The weights are those of BM25F, by which a word counts more in a short definition, and less
 * each time it comes again. Then it counts the entries that use each headword.
 */
export function writeTextIndex(db: Database, addFile: (text: string) => string): void {
  const summary: IndexSummary = { files: [], common: [], abbreviations: abbreviations() };
  const lines = new Map<string, { headwords: number; last: number; line: string }>();
  const uses = new Map<string, number>();
  let number = 0;
  for (const { key, text } of headwords(db)) {
    const found = new Map<string, { count: number; parts: number }>();
    const words = new Set<string>();
    let length = 0;
    for (const { kind, runs } of partsOf(text)) {
      const part = PARTS.findIndex((part) => part === kind);
      const said = kind === 'headword' ? spellings(key, runs) : textOf(runs);
      for (const { word, stems } of termsIn(said, summary.abbreviations)) {
        words.add(word);
        if (kind === 'definition') length++;
        for (const stem of stems) {
          const { count, parts } = found.get(stem) ?? { count: 0, parts: 0 };
          found.set(stem, {
            count: count + WEIGHTS[kind],
            parts: part < 0 ? parts : parts | (1 << part),
          });
        }
      }
    }
    for (const word of words) uses.set(word, (uses.get(word) ?? 0) + 1);
    const share = 0.3 + (0.7 * (length + 8)) / (USUAL_LENGTH + 8);
    for (const [stem, { count, parts }] of found) {
      const { headwords, last, line } = lines.get(stem) ?? { headwords: 0, last: 0, line: '' };
      const weight = Math.max(1, Math.round((HEAVIEST * count) / (count + 1.2 * share)));
      lines.set(stem, {
        headwords: headwords + 1,
        last: number,
        line: line + writePosting(number - last, parts, weight),
      });
    }
    number++;
  }
  let text = '';
  let first = '';
  const finish = () => {
    if (text) summary.files.push({ first, file: addFile(text) });
    text = '';
  };
  for (const [stem, { headwords, line }] of Array.from(lines).sort(([a], [b]) =>
    a < b ? -1 : 1
  )) {
    if (headwords > MOST_HEADWORDS) {
      summary.common.push(stem);
      continue;
    }
    if (!text) first = stem;
    text += `${stem} ${line}\n`;
    if (text.length >= FILE_CHARACTERS) finish();
  }
  finish();
  db.run('DROP TABLE IF EXISTS text_index');
  db.run('CREATE TABLE text_index (summary TEXT NOT NULL)');
  db.run('INSERT INTO text_index VALUES (?)', [JSON.stringify(summary)]);
  const count = db.prepare('UPDATE entries SET uses = ? WHERE key = ?');
  for (const { key } of db.query<{ key: string }, []>('SELECT key FROM entries').all()) {
    const [first, ...others] = Array.from(termsIn(key), ({ word }) => word);
    if (!others.length) count.run(uses.get(first) ?? 0, key);
  }
}
