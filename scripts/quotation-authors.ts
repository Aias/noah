import type { DictionaryEntry, LexicalBlock, Quotation } from '../app/lib/types';
import authorNames from './author-names.json';
import { slugify } from './slug';

/** The sense, compound or homograph that a quotation illustrates. */
interface QuotationOwner {
  id: string;
  label: string;
}

const SCRIPTURE =
  /^(?:(?:[1-4I]\.?\s*)?[A-Z][a-z]+\.?\s*(?:[ivxlcdm]+|\d+)(?:[.:,]\s*|\s+)\d+|(?:[23]\.?\s*John|Jude|Obad|Ob|Philem|Phil)\.?\s+\d+)/;

const AUTHOR_NAMES = new Map(Object.entries(authorNames));
/** The printed forms that name different people in different entries. */
const SHARED_FORMS = new Set(
  [...AUTHOR_NAMES.keys()].flatMap((key) => (key.includes('@') ? key.split('@')[0] : []))
);

/** A name in running text, and the quotation that it follows. */
export const CITED_AUTHOR = /(<span class="au[^"]*">)(.*?)(<\/span>)/gs;
const QUOTED = new RegExp(`“((?:(?!”).)*)”(?:\\s|</?[^>]*>)*${CITED_AUTHOR.source}`, 'gs');

function terminate(attribution: string): string {
  return attribution.replace(/[\s.,;:]*$/, '.');
}

export function quotationAuthor(attribution: string, entryKey: string) {
  const stripped = terminate(attribution.replace(/\s*(?:[([]|,\s*\d{4}\b).*/, ''));
  const cited = SCRIPTURE.test(stripped) ? 'Bible.' : stripped;
  const form = slugify(cited.replace(/\./g, ''));
  const known = AUTHOR_NAMES.get(`${form}@${entryKey}`);
  const name = known ?? AUTHOR_NAMES.get(form) ?? cited;
  return {
    slug: slugify(name.replace(/–/g, '-').replace(/\./g, '')),
    name,
    cited,
    citation: terminate(attribution) === cited ? null : attribution,
    isShared: !known && SHARED_FORMS.has(form),
  };
}

export function plainText(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
}

/** The quotations in a block: the block itself, or words in quotation marks that a name follows. */
export function quotationsIn(block: LexicalBlock): Quotation[] {
  if (block.kind === 'quotation') return [block];
  if ('content' in block || block.kind === 'figure') return [];
  return Array.from(block.html.matchAll(QUOTED), ([, html, , author]) => ({
    kind: 'quotation',
    html,
    authors: [plainText(author)],
  }));
}

/** A block with the quotations that are wanted inside `mark` elements. */
export function markQuotations(
  block: LexicalBlock,
  isWanted: (quotation: Quotation) => boolean
): LexicalBlock {
  if ('content' in block || block.kind === 'figure') return block;
  if (block.kind === 'quotation')
    return isWanted(block) ? { ...block, html: `<mark>${block.html}</mark>` } : block;
  const html = block.html.replace(QUOTED, (found, html: string, _start, author: string) =>
    isWanted({ kind: 'quotation', html, authors: [plainText(author)] })
      ? found.replace(`“${html}”`, '<mark>$&</mark>')
      : found
  );
  return { ...block, html };
}

function* quotations(
  content: ReadonlyArray<LexicalBlock>,
  owner: QuotationOwner | null
): Generator<Quotation & { owner: QuotationOwner | null }> {
  for (const block of content) {
    for (const quotation of quotationsIn(block)) yield { ...quotation, owner };
    if (block.kind === 'section') yield* quotations(block.content, owner);
    else if (block.kind === 'sense' || block.kind === 'compound') {
      const label =
        block.kind === 'sense'
          ? [owner?.label, block.number].filter(Boolean).join(' ')
          : block.headwords.join(', ');
      yield* quotations(block.content, block.id ? { id: block.id, label } : owner);
    }
  }
}

export function entryQuotations(entry: DictionaryEntry) {
  return entry.homographs
    .flatMap((homograph) => [
      ...quotations(
        homograph.content,
        homograph.id ? { id: homograph.id, label: homograph.partOfSpeech ?? '' } : null
      ),
    ])
    .flatMap(({ html, authors, owner }) =>
      authors.map((author) => ({ ...quotationAuthor(author, entry.key), html, owner }))
    )
    .filter(({ slug }) => slug);
}
