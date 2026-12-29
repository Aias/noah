/** Bytes for each definition, with a bit for each number of its vector. */
const BYTES = 96;
/** The most definitions to rank. */
const MOST = 500;

/** A definition by its headword and its place among those of the headword. */
interface Place {
  id: string;
  place: number;
}

/** Finds definitions by their meaning, in the file that `scripts/meanings.py` writes. */
export class MeaningIndex {
  private bits: Uint8Array;
  private places: string[];

  constructor(file: ArrayBuffer) {
    const length = new DataView(file).getUint32(0, true) * BYTES;
    this.bits = new Uint8Array(file, 4, length);
    this.places = new TextDecoder().decode(new Uint8Array(file, 4 + length)).split('\n');
  }

  /** The definitions nearest to a vector, with the best first. A number counts for a definition whose bit is 1, and against one whose bit is 0. */
  nearest(vector: ReadonlyArray<number>): Place[] {
    const { bits, places } = this;
    // What each byte that a definition can have adds to its score, so that no number is added twice.
    const sums = Float32Array.from({ length: BYTES * 256 }, (_, i) =>
      vector
        .slice((i >> 8) * 8, (i >> 8) * 8 + 8)
        .reduce((sum, number, bit) => sum + (i & (128 >> bit) ? number : -number), 0)
    );
    const scores = new Float32Array(places.length);
    for (let row = 0, at = 0; row < scores.length; row++) {
      let score = 0;
      for (let byte = 0; byte < sums.length; byte += 256) score += sums[byte + bits[at++]];
      scores[row] = score;
    }
    const lowest = scores.toSorted().at(-MOST) ?? -Infinity;
    return Array.from(scores.keys())
      .filter((row) => scores[row] >= lowest)
      .sort((a, b) => scores[b] - scores[a])
      .map((row) => {
        const [id, place] = places[row].split(' ');
        return { id, place: Number(place) };
      });
  }
}
