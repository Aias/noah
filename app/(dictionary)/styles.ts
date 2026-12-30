import {
  BOLD,
  ITALIC,
  LANGUAGE,
  MUTED,
  SMALL,
  SMALL_CAPS,
  SMALLER,
  STYLE_COUNT,
  SUBSCRIPT,
  SUPERSCRIPT,
} from './format';

const SCRIPT_SCALE = 0.7;
/** The upright bold is another typeface, whose small letters are taller than those of the text. */
const BOLD_SCALE = 0.88;
/** The size of quotations, notes and authors beside that of the text. */
export const SMALL_SCALE = 0.6875 / 0.8125;

const STYLE_CLASSES: ReadonlyArray<readonly [number, string]> = [
  [ITALIC, 'italic'],
  [BOLD, 'font-bold'],
  [SMALL_CAPS, '[font-variant-caps:small-caps]'],
  [LANGUAGE, '[font-variant-caps:all-small-caps]'],
  [MUTED, 'text-muted-foreground'],
  [SUPERSCRIPT, 'align-super'],
  [SUBSCRIPT, 'align-sub'],
];

/** The size of each style beside that of the text. */
export const scales = Array.from(
  { length: STYLE_COUNT },
  (_, style) =>
    (style & SMALL ? SMALL_SCALE : 1) *
    (style & SMALLER ? SMALL_SCALE : 1) *
    (style & (SUPERSCRIPT | SUBSCRIPT) ? SCRIPT_SCALE : 1) *
    ((style & (BOLD | ITALIC)) === BOLD ? BOLD_SCALE : 1)
);
/** What an element needs to draw each style. */
export const attributes = scales.map((scale, style) => {
  const names = STYLE_CLASSES.flatMap(([bit, name]) => (style & bit ? [name] : []));
  return (
    (names.length ? ` class="${names.join(' ')}"` : '') +
    (scale === 1 ? '' : ` style="font-size:${scale}em"`)
  );
});
