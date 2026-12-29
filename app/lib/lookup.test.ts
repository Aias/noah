import { expect, test } from 'bun:test';
import { findNear } from './lookup.ts';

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
