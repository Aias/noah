import { Database } from 'bun:sqlite';
import { definitionsIn, hasWord, textOf, type Run } from '../app/(dictionary)/entry-parts';
import { BOLD, MUTED, SMALL } from '../app/(dictionary)/format';
import { DATABASE_FILE } from './dictionary-source';
import { headwords } from './text-index';

const isBold = ({ style }: Run) => (style & (BOLD | SMALL)) === BOLD;

/** The phrases that a definition is of, as in "April fool, Court fool, etc." */
function phrasesOf(runs: ReadonlyArray<Run>): string {
  const said = runs.filter(({ text }) => hasWord(text) && !/^\W*(?:or|and)\W*$/.test(text));
  const end = said.findIndex((run) => !isBold(run));
  return said
    .slice(0, end < 0 ? undefined : end)
    .map(({ text }) => text.trim())
    .join(', ');
}

/** What a definition says, without its number, its labels, the authors it quotes and its examples. */
function meaningOf(runs: ReadonlyArray<Run>): string {
  return textOf(runs.filter(({ style }) => !(style & (BOLD | MUTED))))
    .replace(/[,;:]\s+(?:—\s+)?as,\s.*$/s, '')
    .replace(/\s+/g, ' ')
    .replace(/^[^\p{L}\p{N}]*(?:or\b[^\p{L}\p{N}]*)*(?:[a-z]\)[^\p{L}\p{N}]*)?/u, '')
    .trim();
}

// Writes the definitions for `meanings.py`: the headword, the place among its definitions, the word or the phrases, and the meaning.
const lines: string[] = [];
for (const { id, key, text } of headwords(new Database(DATABASE_FILE, { readonly: true })))
  for (const [place, { runs }] of definitionsIn(text).entries()) {
    const meaning = meaningOf(runs);
    if (hasWord(meaning)) lines.push([id, place, phrasesOf(runs) || key, meaning].join('\t'));
  }
await Bun.write(Bun.stdout, lines.join('\n'));
