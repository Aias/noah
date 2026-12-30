import type { Database } from 'bun:sqlite';
import { PARTS, partsOf, textOf, type Run } from '../app/(dictionary)/entry-parts';
import { BOLD, ENTRY, headwordId, isSection } from '../app/(dictionary)/format';
import { readFrontMatter } from '../app/lib/printed-blocks';
import {
  HEAVIEST,
  PLACE,
  termsIn,
  wordsIn,
  writePosting,
  type IndexSummary,
} from '../app/lib/text-index';

/** Stems in more headwords than this are only sought in quotation marks, as "of" and "the" are. */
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
      .flatMap(wordsIn);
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
  return Array.from(new Set(wordsIn(`${key} ${printed}`))).join(' ');
}

/** What a search knows before it reads any file, as JSON. */
export function indexSummary(db: Database): string {
  return db.query<{ summary: string }, []>('SELECT summary FROM text_index').get()?.summary ?? '';
}

/**
 * Writes the files that `TextIndex` searches: a line for each stem and each word with it, with the
 * headwords that contain the word. The weights are those of BM25F, by which a word counts more in a
 * short definition, and less each time it comes again. Then it counts the entries that use each
 * headword.
 */
export function writeTextIndex(db: Database, addFile: (text: string) => string): void {
  const summary: IndexSummary = { files: [], common: [], abbreviations: abbreviations() };
  const lines = new Map<string, { last: number; line: string }>();
  /** How many headwords have a stem. */
  const spread = new Map<string, number>();
  const uses = new Map<string, number>();
  const countUp = (counts: Map<string, number>, words: Iterable<string>) => {
    for (const word of new Set(words)) counts.set(word, (counts.get(word) ?? 0) + 1);
  };
  let number = 0;
  for (const { key, text } of headwords(db)) {
    const found = new Map<string, { count: number; parts: number; places: number[] }>();
    const words = new Set<string>();
    let length = 0;
    let place = 0;
    for (const { kind, runs } of partsOf(text)) {
      const at = PARTS.findIndex((part) => part === kind);
      const part = at < 0 ? PARTS.length : at;
      const said = kind === 'headword' ? spellings(key, runs) : textOf(runs);
      for (const { word, stems } of termsIn(said, summary.abbreviations)) {
        words.add(word);
        place += PLACE;
        if (kind === 'definition') length++;
        for (const stem of stems) {
          const { count, parts, places } = found.get(`${stem} ${word}`) ?? {
            count: 0,
            parts: 0,
            places: [],
          };
          found.set(`${stem} ${word}`, {
            count: count + WEIGHTS[kind],
            parts: parts | (1 << part),
            places: [...places, place + part],
          });
        }
      }
      // A phrase doesn't run on from one part to the next.
      place += PLACE;
    }
    countUp(uses, words);
    countUp(
      spread,
      Array.from(found.keys(), (name) => name.split(' ')[0])
    );
    const share = 0.3 + (0.7 * (length + 8)) / (USUAL_LENGTH + 8);
    for (const [name, { count, parts, places }] of found) {
      const { last, line } = lines.get(name) ?? { last: 0, line: '' };
      const weight = Math.round((HEAVIEST * count) / (count + 1.2 * share));
      const most = HEAVIEST - 1;
      lines.set(name, {
        last: number,
        line:
          line + writePosting(number - last, parts, Math.min(most, Math.max(1, weight)), places),
      });
    }
    number++;
  }
  for (const [stem, headwords] of spread) if (headwords > MOST_HEADWORDS) summary.common.push(stem);
  let text = '';
  let first = '';
  let previous = '';
  const finish = () => {
    if (text) summary.files.push({ first, file: addFile(text) });
    text = '';
  };
  for (const [name, { line }] of Array.from(lines).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [stem] = name.split(' ');
    if (text.length >= FILE_CHARACTERS && stem !== previous) finish();
    if (!text) first = stem;
    text += `${name} ${line}\n`;
    previous = stem;
  }
  finish();
  db.run('DROP TABLE IF EXISTS text_index');
  db.run('CREATE TABLE text_index (summary TEXT NOT NULL)');
  db.run('INSERT INTO text_index VALUES (?)', [JSON.stringify(summary)]);
  const count = db.prepare('UPDATE entries SET uses = ? WHERE key = ?');
  for (const { key } of db.query<{ key: string }, []>('SELECT key FROM entries').all()) {
    const [first, ...others] = wordsIn(key);
    if (!others.length) count.run(uses.get(first) ?? 0, key);
  }
}
