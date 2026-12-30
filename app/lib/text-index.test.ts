import { expect, test } from 'bun:test';
import { WordList } from './lookup.ts';
import { matchesIn, PLACE, TextIndex, writePosting } from './text-index.ts';

const [definition, etymology] = [1, 2];
const words = new WordList(
  [
    'Aegis\t\tNoun\t1',
    'Buckler\t\tNoun|Verb\t2',
    'Shield\t\tNoun|Verb\t6',
    'Shieldless\t\tAdjective\t0',
  ].join('\n')
);
const index = new TextIndex(
  { files: [{ first: 'cover', file: 'c' }], common: ['the'], abbreviations: {} },
  words,
  () =>
    Promise.resolve(
      [
        `cover cover ${writePosting(1, definition, 9, [PLACE])}`,
        `cover covered ${writePosting(4, definition, 30, [PLACE, 9 * PLACE])}`,
        `shield shield ${writePosting(0, definition, 30, [PLACE])}${writePosting(1, etymology, 5, [2 * PLACE + 1])}${writePosting(3, definition, 9, [2 * PLACE])}`,
        `shield shields ${writePosting(3, definition, 8, [PLACE])}`,
        '',
      ].join('\n')
    )
);
const slugsFor = async (text: string) =>
  (await index.search(text)).headwords.map(({ slug }) => slug);

test('puts the entry of the word first in its own order, then the headwords that weigh more', async () => {
  expect(await slugsFor('shield')).toEqual(['shield', 'shield/2', 'aegis', 'buckler']);
  expect(await slugsFor('the shield, covered')).toEqual(['shield/2', 'buckler']);
});

test('corrects a word that no entry contains, and completes one that the reader is typing', async () => {
  expect(await index.search('sheild')).toMatchObject({ missing: 'sheild', shown: 'shield' });
  expect(await index.search('shelf')).toMatchObject({ missing: 'shelf', similar: [] });
  const { missing, headwords } = await index.search('shie');
  expect(missing).toBeUndefined();
  expect(headwords).toHaveLength(4);
  expect(await index.search('the')).toMatchObject({ common: 'the', headwords: [] });
});

test('finds what is in quotation marks only as it is', async () => {
  expect(await slugsFor('"shields"')).toEqual(['shield']);
  expect(await slugsFor('“covered shield”')).toEqual(['shield/2']);
  expect(await slugsFor('"shield covered"')).toEqual([]);
  expect(await slugsFor('"covered" shields')).toEqual(['shield/2']);
  expect(await index.search('"sheild"')).toMatchObject({ missing: '"sheild"', similar: [] });
  const { sought } = await index.search('"covered shield"');
  const matches = matchesIn('Shields that covered a shield; a covered shield.', sought);
  expect(matches.map(({ first, last }) => [first.start, last.end])).toEqual([[33, 47]]);
});
