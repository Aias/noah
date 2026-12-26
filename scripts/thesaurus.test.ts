import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import type { Homograph } from '../app/lib/types';
import { buildThesaurus } from './thesaurus';

const noun = (html: string): Homograph => ({
  headword: '',
  alternateHeadwords: [],
  partOfSpeech: 'noun',
  header: [],
  content: [{ kind: 'definition', html }],
});

function synonymsIn(entries: Record<string, Homograph[]>, aliases: Record<string, string> = {}) {
  const db = new Database();
  db.run('CREATE TABLE entries (key TEXT, slug TEXT, data TEXT)');
  db.run('CREATE TABLE aliases (normalized_key TEXT, key TEXT)');
  for (const [key, homographs] of Object.entries(entries)) {
    const data = JSON.stringify({ key, slug: key, homographs });
    db.run('INSERT INTO entries VALUES (?, ?, ?)', [key, key, data]);
    db.run('INSERT INTO aliases VALUES (?, ?)', [key, key]);
  }
  for (const [alias, key] of Object.entries(aliases))
    db.run('INSERT INTO aliases VALUES (?, ?)', [alias, key]);
  const thesaurus = buildThesaurus(db);
  return (key: string) => thesaurus.get(key)?.synonyms.map(({ word }) => word) ?? [];
}

test('links a word and the words that define it in both directions', () => {
  const synonyms = synonymsIn({
    zib: [noun('A long story; a zub, or zob.')],
    zub: [noun('A pile.')],
    zob: [noun('A heap.')],
  });
  expect(synonyms('zib')).toEqual(['zub', 'zob']);
  expect(synonyms('zub')).toEqual(['zib']);
});

test('does not give an entry the synonyms of a phrase inside it', () => {
  const synonyms = synonymsIn(
    { zib: [noun('A zub wort.')], zub: [noun('A pile.')] },
    { 'zub wort': 'zub' }
  );
  expect(synonyms('zib')).toEqual(['zub wort']);
  expect(synonyms('zub')).toEqual([]);
});

test('leaves out words that only describe another or point to an opposite', () => {
  const synonyms = synonymsIn({
    zib: [noun('The zub, or zob, zeb.')],
    unzub: [noun('See zub.')],
    zub: [noun('A pile.')],
    zob: [noun('A heap.')],
    zeb: [noun('A fish.')],
  });
  expect(synonyms('zib')).toEqual([]);
  expect(synonyms('unzub')).toEqual([]);
});

test('gives a synonym to the homograph that means the same', () => {
  const synonyms = synonymsIn({
    zib: [noun('A zub; a sweet dish of cream.')],
    zub: [noun('An idiot.'), noun('Gooseberries crushed with cream.')],
  });
  expect(synonyms('zub')).toEqual([]);
  expect(synonyms('zub/2')).toEqual(['zib']);
});
