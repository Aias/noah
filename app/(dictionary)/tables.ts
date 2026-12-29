import type { Chunk } from './chunk';
import { SMALL } from './format';
import type { Typesetter } from './typesetter';

/** Rems of a column that a sample of type leaves empty. */
const BESIDE_SAMPLE = 2.25;
/** The most ems between two columns of a table. */
const CELL_GAP = 1;
/** The least part of the rows of a table that must fit in the column for its cells to line up. */
const SHORT_ROWS = 0.75;
/** The least text in the first of two columns, beside that in the second, for them to be halves. */
const PAIRED = 0.6;
const FIGURES = /^[−-]?[\d.,]*\d[\d.,]*$|^—$/;

/** Sets the cells of a table below each other, or apart where its rows are wider than the column. */
export function alignTables(
  { words, before, tables }: Chunk,
  width: number,
  typesetter: Typesetter
): void {
  const space = typesetter.spaces[SMALL];
  const cellGap = CELL_GAP * typesetter.size;
  const rowWidth = width - typesetter.indent;
  const inCells = new Set(tables.flat().map((index) => index + 1));
  for (const [index, word] of words.entries()) {
    if (!word.draw) continue;
    const widest = inCells.has(index) ? Infinity : width - BESIDE_SAMPLE;
    Object.assign(word, word.draw(Math.min(1, widest / word.draw(1).width)));
  }
  for (const table of tables) {
    const widths: number[] = [];
    /** Cells of each column that are figures, less four for each other one that is not empty. */
    const figures: number[] = [];
    const totals: number[] = [];
    let column = 0;
    const cells = table.map((index, cell) => {
      column = before[index] === 'paragraph' ? 0 : column + 1;
      let end = index + 1;
      let length = 0;
      for (; end < (table[cell + 1] ?? words.length) && before[end] !== 'paragraph'; end++) {
        const spaced = before[end] === 'space' || before[end] === 'tie';
        length +=
          words[end].width +
          (spaced ? typesetter.spaceBefore(words[end], words[end - 1], true) : 0);
      }
      widths[column] ??= 0;
      figures[column] ??= 0;
      totals[column] = (totals[column] ?? 0) + length;
      if (length)
        figures[column] += end === index + 2 && FIGURES.test(words[index + 1].text) ? 1 : -4;
      return { index, column, length, span: 1 };
    });
    for (let cell = cells.length - 2; cell >= 0; cell--)
      if (before[cells[cell + 1].index] === 'nothing') cells[cell].span += cells[cell + 1].span;
    const room = (from: number, to: number, gap: number) =>
      widths.slice(from, to).reduce((sum, each) => sum + each + gap, 0);
    for (const { column, length, span } of [...cells].sort((a, b) => a.span - b.span))
      widths[column + span - 1] += Math.max(0, length + space - room(column, column + span, space));
    // The samples in a table shrink together, so that their sizes still compare.
    const samples = cells.filter(({ length, index }) => length && words[index + 1].draw);
    const sampled = new Set(samples.map(({ column }) => column));
    const excess = room(0, widths.length, cellGap) - cellGap - rowWidth;
    const scale = 1 - excess / Array.from(sampled).reduce((sum, at) => sum + widths[at], 0);
    if (excess > 0 && samples.length) {
      for (const at of sampled) widths[at] *= scale;
      for (const cell of samples) cell.length *= scale;
      for (const { index } of samples)
        Object.assign(words[index + 1], words[index + 1].draw?.(scale));
    }
    const half = rowWidth / 2 - cellGap;
    if (widths.length === 2 && widths[0] <= half && totals[0] > totals[1] * PAIRED)
      widths.fill(half);
    const widestGap = () =>
      Math.min(cellGap, (rowWidth - room(0, widths.length, 0)) / Math.max(1, widths.length - 1));
    let gap = widestGap();
    if (gap < space) {
      const last = widths.length - 1;
      const lengths = cells
        .flatMap(({ column, length }) => (column === last ? [length] : []))
        .sort((a, b) => a - b);
      widths[last] = lengths[Math.floor(lengths.length * SHORT_ROWS)];
      gap = widestGap();
    }
    let x = 0;
    for (const { index, column, length } of cells) {
      if (!column) x = 0;
      const at =
        room(0, column, gap) + (figures[column] >= 0 ? Math.max(0, widths[column] - length) : 0);
      const next = gap >= space ? at - x : before[index] === 'space' ? cellGap : 0;
      const wide = Math.max(0, next - (before[index] === 'space' ? space : 0));
      words[index].width = wide;
      words[index].hangingAtStart = column ? wide : 0;
      words[index].cellStart = gap < space ? 0 : room(0, column, gap);
      words[index].html = `<span class="inline-block" style="width:${wide}rem"></span>`;
      x = Math.max(x, at) + length;
    }
  }
}
