import { expect, test } from 'bun:test';
import { MeaningIndex } from './meaning-index';

test('ranks definitions by how many signs they share with a vector, and reads their places', () => {
  const bits = new Uint8Array(4 + 3 * 96);
  bits[0] = 3;
  // The highest bit of a byte is for the first of its eight numbers.
  bits.set([0b1000_0000], 4 + 96);
  bits.set([0b1100_0000], 4 + 2 * 96);
  const names = new TextEncoder().encode('hive 0\nbee/2 4\napiary 1');
  const index = new MeaningIndex(new Uint8Array([...bits, ...names]).buffer);
  const vector = Array.from({ length: 768 }, (_, i) => (i < 2 ? 1 : -1));
  expect(index.nearest(vector)).toEqual([
    { id: 'apiary', place: 1 },
    { id: 'bee/2', place: 4 },
    { id: 'hive', place: 0 },
  ]);
});
