import { expect, test } from 'bun:test';
import { WordList } from './lookup.ts';
import { TextIndex, writePosting } from './text-index.ts';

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
        `cover ${writePosting(1, definition, 9)}${writePosting(3, definition, 30)}`,
        `shield ${writePosting(0, definition, 30)}${writePosting(1, etymology, 5)}${writePosting(2, definition, 8)}${writePosting(1, definition, 9)}`,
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
