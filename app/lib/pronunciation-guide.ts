import { join } from 'node:path';
import { pictureMasks, tieDots } from '../(dictionary)/format';
import { readBlocks, type Block } from './printed-blocks';

export const GUIDE_FILE = join(process.cwd(), 'src', 'pronunciation-guide.jsonl');

/** A section, heading or drawing of the printed guide, or the rows of a word in the table of § 277. */
export interface GuidePart extends Block {
  /** The entries that the rows are for. */
  slugs?: ReadonlyArray<string>;
}

function isGuidePart(block: Block): block is GuidePart {
  return !('slugs' in block) || Array.isArray(block.slugs);
}

export function readGuide(): GuidePart[] {
  return readBlocks(GUIDE_FILE).map((part) => {
    if (!isGuidePart(part)) throw new Error(`Invalid words in the guide: ${part.id}`);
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
