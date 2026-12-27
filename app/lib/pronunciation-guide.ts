import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pictureMasks, tieDots } from '../(dictionary)/format';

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
      const html = tieDots(part.html)
        .replace(
          /<img src="([^"]+)"/,
          (image, file) => `${image} class="engraving" style="${pictureMasks(file)}"`
        )
        // A word joiner stops a line from ending after the hyphen of a suffix.
        .replace(/(?<=[\s(>])-(?=\p{L})/gu, '-\u2060');
      return { ...part, html };
    });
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

/** The rows of a word, with each pronunciation once beside the authorities that give it. */
function wordHtml(rows: string, link: string): string {
  const words = Array.from(
    rows.matchAll(/<th scope="row">(.*?)<\/th>(.*?)<\/tr>/g),
    ([, word, cells]) => {
      const given = Array.from(cells.matchAll(/<td>(.*?)<\/td>/g), ([, said]) => said);
      const said = [...new Set(given)].filter(Boolean).map((one) => {
        const by = AUTHORITIES.filter((_, i) => given[i] === one).join(', ');
        return `<tr><td>${one}</td><td>${by}</td></tr>`;
      });
      return `<tr><th scope="col">${word}</th><th>${link}</th></tr>${said.join('')}`;
    }
  );
  return `<table class="word">${words.map((word) => `<tbody>${word}</tbody>`).join('')}</table>`;
}

/** A part by itself, with the number of its section as a link to its place in the guide. */
export function partHtml({ id, slugs, html }: GuidePart): string {
  if (!id || !/^\d/.test(id)) return html;
  const link = `<a href="/pronunciation#${id}">§ ${parseInt(id)}</a>`;
  return slugs ? wordHtml(html, link) : html.replace(/^<\w+>/, `$&${link}. `);
}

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
