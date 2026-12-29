import type { DictionaryEntry, LexicalBlock, Quotation } from '../app/lib/types';
import authorNames from './author-names.json';
import { slugify } from './slug';

/** The sense, compound or homograph that a quotation illustrates. */
interface QuotationOwner {
  id: string;
  label: string;
}

/** A verse of the Bible, unlike a scene of a play or a chapter of Pliny. */
const SCRIPTURE =
  /^(?!Coriolanus|Plin)(?:(?:[1-4I]\.?\s*)?[A-Z][a-z]+\.?\s*(?:[ivxlcdm]+|\d+)(?:[.:,]\s*|\s+)\d+|(?:[23]\.?\s*John|Jude|Obad|Ob|Philem|Phil)\.?\s+\d+)/;

const AUTHOR_NAMES = new Map(Object.entries(authorNames));
/** The printed forms that name different people in different entries. */
const SHARED_FORMS = new Set(
  [...AUTHOR_NAMES.keys()].flatMap((key) => (key.includes('@') ? key.split('@')[0] : []))
);

/** The blocks whose text runs on from one to the next, so that one can name the author of words in another. */
const RUNS_ON: ReadonlySet<string> = new Set(['definition', 'label', 'text']);
/** Stand between two blocks that run on, and between others. */
const JOINT = '\uE000';
const WALL = '\uE001';

/** A name in running text. */
export const CITED_AUTHOR = /(<span class="au[^"]*">)(.*?)(<\/span>)/gs;
/** What can stand between a quotation and its author: a label such as "[Obs.]", or what the words mean. */
const ASIDE = /(?:[\s.,\uE000]|<\/?[^>]*>|\[[^\]]*\]|\((?:i\. ?e\.|that is)[^)]*\))*[[(]?/;
/** Words in quotation marks, which can quote others in turn, and the name of their author. */
const QUOTED = new RegExp(
  `“((?:[^“”\uE000\uE001]|“[^“”\uE000\uE001]*”)*)”${ASIDE.source}${CITED_AUTHOR.source}`,
  'gs'
);
/** The headword where the book prints it in italics, in an example or a quotation. */
const HEADWORD = /<(em|span) class="x?ex">.*?<\/\1>/gs;
/** A definition that quotes this many words without the headword quotes a sentence. */
const SENTENCE = 7;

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

/** Whether a definition only puts a name in quotation marks, as in "the “best man”", which the author didn't write. */
function isName(html: string, before: string): boolean {
  const rest = html.replace(HEADWORD, '');
  const isInContext = rest !== html && /\p{L}/u.test(plainText(rest));
  const startsSentence = !/[^.\s]\s*$/.test(plainText(before));
  return !isInContext && !startsSentence && html.split(/\s+/).length < SENTENCE;
}

/** A quotation, with the places of the block that it stands in and of the one that names its author. */
export interface PlacedQuotation extends Quotation {
  from: number;
  to: number;
}

/** The quotations among some blocks: whole blocks, or words in quotation marks that a name follows. */
export function quotationsIn(blocks: ReadonlyArray<LexicalBlock>): PlacedQuotation[] {
  let text = '';
  const starts = blocks.map((block, i) => {
    text += RUNS_ON.has(block.kind) && RUNS_ON.has(blocks[i - 1]?.kind) ? JOINT : WALL;
    const start = text.length;
    if ('html' in block && block.kind !== 'quotation' && block.kind !== 'figure')
      text += block.html;
    return start;
  });
  const placeOf = (offset: number) => starts.findLastIndex((start) => start <= offset);
  const quoted = [...text.matchAll(QUOTED)].flatMap((match): PlacedQuotation[] => {
    const [found, html, , author] = match;
    const [from, to] = [placeOf(match.index), placeOf(match.index + found.length - 1)];
    if (blocks[from].kind === 'definition' && isName(html, text.slice(starts[from], match.index)))
      return [];
    return [{ kind: 'quotation', html, authors: [plainText(author)], from, to }];
  });
  return blocks.flatMap((block, i) =>
    block.kind === 'quotation'
      ? [{ ...block, from: i, to: i }]
      : quoted.filter(({ to }) => to === i)
  );
}

function* quotations(
  content: ReadonlyArray<LexicalBlock>,
  owner: QuotationOwner | null
): Generator<Quotation & { owner: QuotationOwner | null }> {
  const quoted = quotationsIn(content);
  for (const [i, block] of content.entries()) {
    for (const quotation of quoted) if (quotation.to === i) yield { ...quotation, owner };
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
