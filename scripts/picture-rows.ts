import { readFileSync } from 'node:fs';
import { PICTURES_FILE } from './dictionary-source';

export interface PictureRow {
  image: string;
  /** The headword and its part of speech, then the sense, compound or item of a list that it illustrates. */
  owner?: string;
  /** Pixels from the left and the top of the page scan. */
  rect: [left: number, top: number, right: number, bottom: number];
  scale?: ReadonlyArray<{
    rect: [left: number, top: number, right: number, bottom: number];
    onFigure?: boolean;
  }>;
  /** Where the gallery shows it. */
  subject?: string;
  /** What the gallery prints under it, if that is shorter than its caption. */
  label?: string;
  /** The id of the headword that it illustrates, if only the gallery shows it. */
  entry?: string;
  caption?: string;
  description?: string;
}

function isPictureRow(value: unknown): value is PictureRow {
  return value !== null && typeof value === 'object' && 'image' in value && 'rect' in value;
}

export const pictureRows: ReadonlyMap<string, PictureRow> = new Map(
  readFileSync(PICTURES_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const row: unknown = JSON.parse(line);
      if (!isPictureRow(row)) throw new Error(`Invalid picture: ${line.slice(0, 80)}`);
      return [row.image, row] as const;
    })
);
