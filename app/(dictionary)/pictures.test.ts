import { expect, test } from 'bun:test';
import { ENTRY, LINK, PICTURE } from './format.ts';
import { findPictures, picturesIn } from './pictures.ts';

const pictures = [
  ['Wall', 'Brickwork.', 'A wall'],
  ['Kiln', 'Kiln.', 'A kiln for bricks'],
  ['Arch', 'Arch.', 'An arch of brick'],
  ['Brick', 'Molded Brick.', 'A block'],
  ['Bond', 'Bonds of Bricks.', 'A wall'],
  ['Firefly', 'American Firefly.', 'A beetle'],
  ['Redwing', 'Agelaius phœniceus.', 'A bird'],
].flatMap(([word, caption, description]) =>
  picturesIn(
    [
      '',
      '',
      '',
      word,
      `${LINK}${word}${LINK}${word}${PICTURE}|1|1|${description}|1${PICTURE}${caption}`,
    ].join(ENTRY),
    'Subject'
  )
);
const found = (...forms: string[]) => findPictures(pictures, forms).map(({ id }) => id);

test('puts whole words before other forms, and those before longer words', () => {
  expect(found('bricks', 'Brick')).toEqual(['Brick', 'Bond', 'Arch', 'Kiln', 'Wall']);
  expect(found('brick')).toEqual(['Brick', 'Arch', 'Bond', 'Kiln', 'Wall']);
});

test('finds words that are typed with a hyphen or without a ligature', () => {
  expect(found('fire-flies', 'Firefly')).toEqual(['Firefly']);
  expect(found('phoeniceus')).toEqual(['Redwing']);
});

test('finds what is in quotation marks only as it is', () => {
  expect(found('"bricks"')).toEqual(['Bond', 'Kiln']);
  expect(found('"molded brick"')).toEqual(['Brick']);
  expect(found('"brick molded"')).toEqual([]);
});
