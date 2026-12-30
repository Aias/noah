import { expect, test } from 'bun:test';
import { findNear, WordList } from './lookup.ts';

const nearest = (text: string, names: string[], commonness = 0) =>
  findNear(
    text,
    names.toSorted().map((name) => ({ name, commonness }))
  ).map(({ name }) => name);

test('corrects swapped, wrong, missing and extra letters', () => {
  const names = ['accommodate', 'pronunciation', 'receive', 'rhythm', 'separate'];
  for (const [typed, meant] of [
    ['recieve', 'receive'],
    ['seperate', 'separate'],
    ['accomodate', 'accommodate'],
    ['pronounciation', 'pronunciation'],
    ['rythm', 'rhythm'],
  ])
    expect(nearest(typed, names)).toEqual([meant]);
});

test('allows more mistakes in a longer word, and none in two letters', () => {
  expect(nearest('ox', ['ax', 'ox', 'oxen'])).toEqual(['ox', 'oxen']);
  expect(nearest('oxen', ['often', 'omen', 'oxen'])).toEqual(['oxen', 'omen']);
});

test('puts the word itself first, then the more common of two others', () => {
  const headwords = [
    { name: 'weald', commonness: 2 },
    { name: 'weird', commonness: 3 },
    { name: 'wield', commonness: 5 },
    { name: 'wild', commonness: 9 },
  ];
  expect(findNear('weald', headwords)[0].name).toBe('weald');
  expect(findNear('weild', headwords)[0].name).toBe('wild');
});

test('finds the word that a text is another form or spelling of', () => {
  const words = new WordList(
    [
      'Attend\t\tverb\t8',
      'Bee\t\tnoun\t6\tbee moth',
      'Ey\t\tnoun\t0',
      'Eye\t\tnoun\t9',
      'Firefly\t\tnoun\t3',
      'Geese\t\tnoun\t5',
      'Goose\t\tnoun\t7\tgeese',
      'Sea horse\t\tnoun\t0',
    ].join('\n')
  );
  for (const [typed, meant] of [
    ['eyes', 'Eye'],
    ['geese', 'Goose'],
    ['fire-flies', 'Firefly'],
    ['seahorse', 'Sea horse'],
  ])
    expect(words.lookUp(typed)?.key).toBe(meant);
  expect(words.lookUp('attendent')).toBeUndefined();
  expect(words.lookUp('"eyes"')).toBeUndefined();
  expect(words.search('geese').map(({ key }) => key)).toEqual(['Geese', 'Goose']);
  const isSimilar = (text: string) => words.search(text).map((found) => found.isSimilar);
  expect(isSimilar('seah')).toEqual([false]);
  expect(isSimilar('eya')).toEqual([true, true]);
  expect(words.formsOf('fire fly')).toContain('Firefly');
  expect(words.formsOf('bee moth')).not.toContain('Bee');
  expect(words.formsOf('"eyes"')).toEqual(['"eyes"']);
  expect(words.search('"horse"').map(({ key }) => key)).toEqual(['Sea horse']);
});
