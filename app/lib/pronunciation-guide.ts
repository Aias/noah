import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const GUIDE_FILE = join(process.cwd(), 'src', 'pronunciation-guide.jsonl');

/** A section, heading or drawing of the printed guide, or the rows of a word in the table of § 277. */
export interface GuidePart {
  id?: string;
  /** The entries that the rows are for. */
  slugs?: ReadonlyArray<string>;
  html: string;
}

function isGuidePart(value: unknown): value is GuidePart {
  return (
    value !== null &&
    typeof value === 'object' &&
    'html' in value &&
    typeof value.html === 'string' &&
    (!('id' in value) || typeof value.id === 'string') &&
    (!('slugs' in value) || Array.isArray(value.slugs))
  );
}

export function readGuide(): GuidePart[] {
  return readFileSync(GUIDE_FILE, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => {
      const part: unknown = JSON.parse(line);
      if (!isGuidePart(part)) throw new Error(`Invalid line in the guide: ${line.slice(0, 80)}`);
      return part;
    });
}

/** A part by itself, with the number of its section as a link to its place in the guide. */
export function partHtml({ id, slugs, html }: GuidePart): string {
  if (!id || !/^\d/.test(id)) return html;
  const number = `<a href="/pronunciation#${id}">§ ${parseInt(id)}.</a> `;
  return slugs
    ? `${number}<table class="synopsis">${html}</table>`
    : html.replace(/^<\w+>/, `$&${number}`);
}

const AUTHORITIES = [
  'Webster',
  'Walker',
  'Smart',
  'Worcester',
  'Stormonth',
  'Imperial Dict.',
  'Encyc. Dict.',
];

/** The whole guide, in the order of the book. */
export function guideHtml(): string {
  const parts = readGuide();
  const rows = parts.filter(({ slugs }) => slugs);
  const start = parts.indexOf(rows[0]);
  const place = ({ id }: GuidePart) => (id ? ` id="${id}"` : '');
  const sections = (list: ReadonlyArray<GuidePart>) =>
    list.map((part) => `<section${place(part)}>${partHtml(part)}</section>`).join('');
  const columns = ['Word', ...AUTHORITIES].map((name) => `<th scope="col">${name}</th>`).join('');
  const words = rows.map((part) => `<tbody${place(part)}>${part.html}</tbody>`).join('');
  return `<h1>Guide to Pronunciation</h1><p>Printing of 1907, pages lv–lxxxviii</p>${sections(parts.slice(0, start))}<table class="synopsis"><thead><tr>${columns}</tr></thead>${words}</table>${sections(parts.slice(start + rows.length))}`;
}
