import { expect, test } from 'bun:test';
import { ENTRY, LINK, PICTURE } from './format.ts';
import { findPictures, matcher, picturesIn, searchable } from './pictures.ts';

test('plural picture searches can fall back to a whole singular without losing the entry', () => {
  const picture = (word: string) =>
    picturesIn(
      [
        '',
        'plate',
        '',
        word,
        LINK + word + LINK + word + PICTURE + word + '.png|10|20|Drawing|1' + PICTURE + word,
      ].join(ENTRY),
      'An engraving'
    );
  const pictures = ['Firefly', 'Dumb-bell', 'Fox', 'Cathedral', 'Harp', 'Harpsichord'].flatMap(
    picture
  );
  for (const [query, word] of [
    ['fire-flies', 'Firefly'],
    ['dumbbells', 'Dumb-bell'],
    ['foxes', 'Fox'],
  ]) {
    const [found] = findPictures(pictures, query);
    expect(found.id).toBe(word);
    expect(found.file).toBe(word + '.png');
  }
  expect(findPictures(pictures, 'cats')).toEqual([]);
  expect(findPictures(pictures, 'blue fireflies')).toEqual([]);
  expect(findPictures(pictures, 'harps').map(({ id }) => id)).toEqual(['Harpsichord']);
});

test('a compound matches its solid spelling whichever form the reader types', () => {
  for (const spelling of ['Dumb-bell', 'Dumbbell', 'Dumb‐bell', 'Dumb‑bell']) {
    for (const query of ['dumbbell', 'dumb-bell', 'dumb‐bell', 'dumb‑bell']) {
      expect(matcher(query)(searchable(spelling))).toBe(true);
    }
  }
  expect(matcher('bell')(searchable('Dumb-bells'))).toBe(true);
  expect(matcher('dumb-bells')(searchable('Dumbbells'))).toBe(true);
  expect(matcher('dumb-bell')(searchable('A bell'))).toBe(false);
});

test('readers can spell out ligatures in illustration captions and still need every word', () => {
  expect(matcher('aeolian harp')(searchable('Æolian harp'))).toBe(true);
  expect(matcher('phoeniceus')(searchable('Agelaius phœniceus'))).toBe(true);
  expect(matcher('Æolian')(searchable('Aeolian harp'))).toBe(true);
  expect(matcher('aeolian flute')(searchable('Æolian harp'))).toBe(false);
  expect(matcher('Æolian')(searchable('Olian'))).toBe(false);
});
