import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PICTURES_FILE } from './dictionary-source';

const PUBLIC = join(import.meta.dir, '..', 'public');
/** The soft edge of the ink around a note, in pixels. */
const EDGE = 2;
const ADDRESS = '/illustrations/';

interface PictureRow {
  image: string;
  scale?: ReadonlyArray<{
    rect: [left: number, top: number, right: number, bottom: number];
    onFigure?: boolean;
  }>;
}

function isPictureRow(value: unknown): value is PictureRow {
  return value !== null && typeof value === 'object' && 'image' in value;
}

const rows = new Map(
  readFileSync(PICTURES_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const row: unknown = JSON.parse(line);
      if (!isPictureRow(row)) throw new Error(`Invalid picture: ${line.slice(0, 80)}`);
      return [ADDRESS + row.image, row] as const;
    })
);

/** The layers of a picture's background that color the notes of its scale, each with a comma after it. */
export function scaleNotes(file: string): string {
  const notes = rows.get(file)?.scale?.filter(({ onFigure }) => !onFigure) ?? [];
  if (notes.length === 0) return '';
  const png = readFileSync(join(PUBLIC, file));
  const across = placement(png.readUInt32BE(16));
  const down = placement(png.readUInt32BE(20));
  return notes
    .map(({ rect: [left, top, right, bottom] }) => {
      const [x, width] = across(left, right);
      const [y, height] = down(top, bottom);
      return `linear-gradient(var(--color-scale) 0 0) ${x} ${y}/${width} ${height} no-repeat,`;
    })
    .join('');
}

/** Finds the position and size of a layer in percent, where a position of 100% puts its end at the end of the picture. */
function placement(whole: number) {
  return (start: number, end: number): [position: string, size: string] => {
    const size = end - start + 2 * EDGE;
    return [percent((start - EDGE) / (whole - size)), percent(size / whole)];
  };
}

function percent(part: number): string {
  return `${Number((part * 100).toFixed(1))}%`;
}
