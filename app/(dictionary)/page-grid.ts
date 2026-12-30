import { pixelsPerRem, type Typesetter } from './typesetter';

/** Sizes in rems. */
export const LINE_HEIGHT = 1;
const MIN_COLUMN = 19.5;
const COLUMN_GAP = 2.25;
const MARGIN = 1;
/** The line of words over the text. */
export const HEAD = 1.75;
/** What each line gains in height when the text is twice as large as a browser usually sets it. */
const LEADING_GROWTH = 0.15;
const USUAL_REM = 16;

export interface Grid {
  columns: number;
  columnWidth: number;
  columnHeight: number;
  /** What each line gains in height because the text is large. */
  leading: number;
  /** The width of the gallery, beside the list of its subjects. */
  platesWidth: number;
  /** Whether the text scrolls smoothly, which it does in a single column, instead of filling pages. */
  isSmooth: boolean;
  typesetter: Typesetter;
}

/** Divides a window into as many columns as fit. Its sizes are in rems. */
export function pageGrid(
  windowWidth: number,
  windowHeight: number,
  typesetter: Typesetter,
  subjectsWidth = 0
): Grid {
  const width = windowWidth - 2 * MARGIN;
  const columns = Math.max(1, Math.floor((width + COLUMN_GAP) / (MIN_COLUMN + COLUMN_GAP)));
  return {
    columns,
    columnWidth: (width - (columns - 1) * COLUMN_GAP) / columns,
    columnHeight: Math.max(LINE_HEIGHT, windowHeight - HEAD - MARGIN),
    leading: LEADING_GROWTH * Math.max(0, pixelsPerRem() / USUAL_REM - 1),
    platesWidth: width - subjectsWidth,
    isSmooth: columns === 1,
    typesetter,
  };
}
