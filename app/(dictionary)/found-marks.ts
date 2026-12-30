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
  for (const { pieces } of matchesAmong(terms, sought))
    for (const piece of pieces) marked.add(new StaticRange(piece));
}

/** Marks what the reader looks for on the pages in view and those drawn after them, or nothing. */
export function showFound(found?: Sought): void {
  sought = found;
  CSS.highlights.set('found', new Highlight());
  for (const { classList } of document.querySelectorAll('.outlined')) classList.remove('outlined');
  const pages = document.querySelector('.dictionary');
  if (pages) markFound(pages);
}

/** One of the matches in a headword, counted from its start. */
export interface FoundMatch {
  sought: Sought;
  match: number;
}

/** Finds the letters of a match between the first word of a headword and that of the next one. */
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
  const found = matchesAmong(terms, sought).at(match);
  return found && { word: found.at, start: found.start, end: found.end };
}
