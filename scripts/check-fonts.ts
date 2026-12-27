import { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FRONT_MATTER_FILE } from '../app/lib/printed-blocks';
import { GUIDE_FILE } from '../app/lib/pronunciation-guide';
import { DATABASE_FILE } from './dictionary-source';

const APP = join(import.meta.dir, '..', 'app');

const included = new Set(readFileSync(join(APP, 'fonts', 'characters.txt'), 'utf8'));
const db = new Database(DATABASE_FILE, { readonly: true });
const used = new Set<string>();
const read = (text: string) =>
  text.match(/[^\0-\x7F]/gu)?.forEach((character) => used.add(character));
for (const file of [GUIDE_FILE, FRONT_MATTER_FILE]) read(readFileSync(file, 'utf8'));
for (const { text } of db
  .query<{ text: string }, []>(
    'SELECT data AS text FROM entries UNION ALL SELECT text FROM text_files WHERE file IN (SELECT synonyms FROM text_chunks)'
  )
  .iterate())
  read(text);
const missing = [...used].filter((character) => !included.has(character));
if (missing.length)
  throw new Error(
    `The fonts have no glyphs for ${missing.join(' ')}. Run \`uv run scripts/build-fonts.py\`.`
  );
