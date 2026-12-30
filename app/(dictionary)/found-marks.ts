import { matchesAmong, termsIn, type Sought, type Term } from '~/lib/text-index';
import type { Chunk } from './chunk';

/** What the reader looks for, which is marked on every page as it is drawn. */
let sought: Sought | undefined;

/** Marks the words that the reader looks for on some pages. */
export function markFound(pages: Element): void {
  const marked = CSS.highlights.get('found');
  if (!sought || !marked) return;
  for (const range of marked) if (!range.startContainer.isConnected) marked.delete(range);
  const walker = document.createTreeWalker(pages, NodeFilter.SHOW_TEXT);
  const terms: Array<Term & { index?: string; pieces: StaticRangeInit[] }> = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const { parentElement, textContent } = node;
    if (!parentElement?.closest('.columns')) continue;
    const pieceAt = (startOffset: number, endOffset: number) => ({
      startContainer: node,
      startOffset,
      endContainer: node,
      endOffset,
    });
    const { word: divided, index } = parentElement.dataset;
    if (!divided) {
      for (const term of termsIn(textContent ?? '', sought.abbreviations))
        terms.push({ ...term, pieces: [pieceAt(term.start, term.end)] });
      continue;
    }
    // A word that is divided between two lines is marked on both.
    const piece = pieceAt(0, textContent?.length ?? 0);
    const last = terms.at(-1);
    if (last?.index === index) last?.pieces.push(piece);
    else for (const term of termsIn(divided)) terms.push({ ...term, index, pieces: [piece] });
  }
  for (const { words } of matchesAmong(terms, sought)) {
    const pieces = words.flatMap(({ pieces }) => pieces);
    const lines = Map.groupBy(pieces, ({ startContainer }) =>
      startContainer.parentElement?.closest('div')
    );
    for (const [first, ...others] of lines.values()) {
      const { endContainer, endOffset } = others.at(-1) ?? first;
      marked.add(new StaticRange({ ...first, endContainer, endOffset }));
    }
  }
}

/** Marks what the reader looks for on the pages in view and those drawn after them, or nothing. */
export function showFound(found?: Sought): void {
  sought = found;
  CSS.highlights.set('found', new Highlight());
  for (const { classList } of document.querySelectorAll('.outlined')) classList.remove('outlined');
  const pages = document.querySelector('.dictionary');
  if (pages) markFound(pages);
}

/** One of the words in a headword that a search looked for, counted from its start. */
export interface FoundMatch {
  sought: Sought;
  match: number;
}

/** Finds the letters of a match, and of those in a row with it, between the first word of a headword and that of the next one. */
export function lettersOf(
  { words }: Chunk,
  headword: number,
  next: number,
  { sought, match }: FoundMatch
): Chunk['outlined'] {
  const terms = words.slice(headword, next).flatMap(({ html, text }, i) =>
    Array.from(html ? [] : termsIn(text, sought.abbreviations), (term) => ({
      ...term,
      at: headword + i,
    }))
  );
  let count = 0;
  const found = matchesAmong(terms, sought).find(({ words }) => (count += words.length) > match);
  if (!found) return undefined;
  const { first, last } = found;
  return { word: first.at, start: first.start, last: last.at, end: last.end };
}
