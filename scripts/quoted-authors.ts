import type { Database } from 'bun:sqlite';
import {
  AUTHORS,
  type ChunkSummary,
  escapeHtml,
  filingKey,
  hrefOf,
} from '../app/(dictionary)/format';
import type { LexicalBlock, Quotation } from '../app/lib/types';
import authorFiling from './author-filing.json';
import { CITED_AUTHOR, plainText, quotationAuthor, quotationsIn } from './quotation-authors';

/** What a quotation or a meaning can stand after. */
export const LEADING: ReadonlySet<string> = new Set([
  'definition',
  'label',
  'note',
  'synonyms',
  'text',
  'usage',
]);

/** Puts a quotation in a block inside a `mark` element. */
function markQuotation(block: LexicalBlock, { html }: Quotation): LexicalBlock {
  if ('content' in block || block.kind === 'figure') return block;
  const words = block.kind === 'quotation' ? html : `“${html}”`;
  return { ...block, html: block.html.replace(words, '<mark>$&</mark>') };
}

/** The blocks that contain some quotations, which it marks, or lead to them, without the others. */
export function leadingTo(
  blocks: ReadonlyArray<LexicalBlock>,
  isWanted: (quotation: Quotation) => boolean
): LexicalBlock[] {
  const wanted = quotationsIn(blocks).filter(isWanted);
  let leads = false;
  return Array.from(blocks.entries())
    .reverse()
    .flatMap(([i, block]): LexicalBlock[] => {
      if ('content' in block) {
        const content = leadingTo(block.content, isWanted);
        if (!content.length) return [];
        leads ||= block.kind === 'sense';
        return [{ ...block, content }];
      }
      const isKept = wanted.some(({ to }) => to === i) || (leads && LEADING.has(block.kind));
      leads ||= isKept;
      const quoted = wanted.filter(({ from }) => from === i);
      return isKept ? [quoted.reduce(markQuotation, block)] : [];
    })
    .reverse();
}

/** The blocks with the name of each author linked to the pages of the definitions that quote them. */
export function linkAuthors(
  blocks: ReadonlyArray<LexicalBlock>,
  entryKey: string,
  hasPages: (author: string) => boolean
): LexicalBlock[] {
  const link = (html: string, { slug }: { slug: string }) =>
    hasPages(slug) ? `<a href="${hrefOf(AUTHORS + slug)}">${html}</a>` : html;
  const quotations = quotationsIn(blocks);
  return blocks.map((block, i): LexicalBlock => {
    if ('content' in block)
      return { ...block, content: linkAuthors(block.content, entryKey, hasPages) };
    if (block.kind === 'quotation') {
      const authorsHtml = block.authors.map((author, i) =>
        link(block.authorsHtml?.[i] ?? escapeHtml(author), quotationAuthor(author, entryKey))
      );
      return { ...block, authorsHtml };
    }
    const quoted = quotations.flatMap(({ authors, to }) => (to === i ? authors : []));
    const html = block.html.replace(CITED_AUTHOR, (name, start, printed, end) => {
      const attribution = plainText(printed);
      const author = quotationAuthor(attribution, entryKey);
      // Only a quotation shows which of the people who share a name is meant.
      if (author.isShared && !quoted.includes(attribution)) return name;
      return start + link(printed, author) + end;
    });
    return { ...block, html };
  });
}

const FILED = new Map(Object.entries(authorFiling));
/** A peer, by the name of the title. */
const PEER = /^(.+?), ((?:\d+\w\w )?(?:Baron|Duke|Earl|Lord|Marquess|Viscount)(?: of)?) (.+)$/;
/** A name, with the last names after those that come first. */
const NAME =
  /^(?:(.+?) )??((?:(?:De|Du|La|Van) )?[^\s,]+)((?:,? (?:[JS]r\.|I{1,3}|IV|the (?:younger|Younger|Elder)|\(.*\)|\d+\w\w Baronet))*)( and .+)?$/;

/** A name with the word that it stands under in a list first, as in "Addison, Joseph". */
export function filedName(name: string): string {
  const filed = FILED.get(name);
  if (filed) return filed;
  if (name.startsWith('The ')) return `${name.slice(4)}, The`;
  const [, bearer, title, place] = name.match(PEER) ?? [];
  if (place) {
    const given = bearer.endsWith(` ${place}`) ? bearer.slice(0, -place.length - 1) : bearer;
    return `${place}, ${given}, ${title}`;
  }
  const [, first, last, suffix, other] = name.match(NAME) ?? [];
  if (!first) return name;
  return `${last}, ${first}${suffix}${other ? `,${other}` : ''}`;
}

interface AuthorRow {
  slug: string;
  name: string;
  quotations: number;
}

/** The rows of a list in alphabetical order, with those that start a letter. */
export function inGroups<Row>(rows: ReadonlyArray<Row>, orderOf: (row: Row) => string) {
  let letter = '';
  return rows
    .map((row) => ({ row, order: orderOf(row) }))
    .sort((a, b) => (a.order < b.order ? -1 : 1))
    .map(({ row, order }) => {
      const startsGroup = !order.startsWith(letter);
      letter = order[0];
      return { ...row, startsGroup };
    });
}

/** The chunks of the pages at an address such as "/authors/john_dryden". */
export function chunksOf(db: Database, address: string): ChunkSummary[] {
  return db
    .query<ChunkSummary, [string]>(
      'SELECT first, headword, characters, file FROM selection_chunks WHERE address = ? ORDER BY id'
    )
    .all(address);
}

/** The authors whom an entry quotes, in alphabetical order. */
export function quotedAuthors(db: Database) {
  const authors = db
    .query<AuthorRow, []>('SELECT slug, name, quotation_count AS quotations FROM authors')
    .all()
    .map((author) => ({ ...author, filed: filedName(author.name) }));
  return inGroups(authors, ({ filed }) => filed.split(', ').map(filingKey).join(' '));
}

/** The authors with the chunks of the definitions that quote each. */
export function authorList(db: Database) {
  return quotedAuthors(db).map((author) => ({
    ...author,
    chunks: chunksOf(db, AUTHORS + author.slug),
  }));
}
