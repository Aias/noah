import type { Picture } from './chunk';
import { engraving, hrefOf } from './format';
import { CAPTION_LINE_HEIGHT, captionHtml } from './line-html';
import { LINE_HEIGHT, type Grid } from './page-grid';
import { FIRST } from './place';
import { PICTURE_SCALE } from './typesetter';

/** Sizes in rems. */
export const PICTURE_GAP = 0.75;
const NARROWEST_CAPTION = 6;
export const NARROWEST_TEXT = 8.5;
/** Pictures shrink to this scale at most to leave room for text beside them. */
const SMALLEST_PICTURE_SCALE = 0.5 / 16;

/** A picture with its caption, by the lines of text that it takes the room of. */
export interface PlacedPicture {
  html: string;
  width: number;
  rows: number;
}

/** Sets the letters of a picture where they stand in its lines. */
function letters({ width, height, description }: Picture, size: string): string {
  const lines = description.split(' ');
  const column = width / Math.max(...lines.map((line) => line.length));
  const rows = lines.flatMap((line, row) =>
    Array.from(
      line.matchAll(/[^\u00A0]+/g),
      ({ 0: text, index }) =>
        `<text x="${(index + text.length / 2) * column}" y="${((row + 0.85) * height) / lines.length}">${text}</text>`
    )
  );
  return (
    `<svg viewBox="0 0 ${width} ${height}" fill="currentColor" font-size="13" text-anchor="middle" style="${size}">` +
    `${rows.join('')}</svg>`
  );
}

export function placePicture(picture: Picture, grid: Grid): PlacedPicture {
  const { captions } = grid.typesetter;
  const besideText = grid.columnWidth - NARROWEST_TEXT - PICTURE_GAP;
  const scaled = picture.width * PICTURE_SCALE;
  let width =
    scaled > besideText && picture.width * SMALLEST_PICTURE_SCALE <= besideText
      ? besideText
      : Math.min(scaled, grid.columnWidth);
  const captionWidth = Math.max(width, NARROWEST_CAPTION);
  const caption =
    captions && picture.caption.words.length
      ? captions.lines(picture.caption, FIRST, captionWidth)
      : [];
  const captionHeight = caption.length * CAPTION_LINE_HEIGHT;
  const lineHeight = LINE_HEIGHT + grid.leading;
  const tallest = Math.floor(grid.columnHeight) - captionHeight - lineHeight;
  width = Math.min(width, (tallest * picture.width) / picture.height);
  const height = (width * picture.height) / picture.width;
  const rows = Math.ceil((height + captionHeight + lineHeight / 2) / lineHeight);
  const size = `width:${width}rem;height:${height}rem`;
  const image = picture.file ? engraving(picture, size) : letters(picture, size);
  return {
    html:
      (picture.address ? `<a href="${hrefOf(picture.address)}">${image}</a>` : image) +
      (caption.length ? `<figcaption>${captionHtml(picture.caption, caption)}</figcaption>` : ''),
    width: captionWidth,
    rows,
  };
}
