import { matchesIn, type Sought } from '~/lib/text-index';
import type { Chunk } from './chunk';

/** What the reader looks for, which is marked on every page as it is drawn. */
let sought: Sought | undefined;

/** Marks the words that the reader looks for on some pages. */
export function markFound(pages: Element): void {
  const marked = CSS.highlights.get('found');
  if (!sought || !marked) return;
  for (const range of marked) if (!range.startContainer.isConnected) marked.delete(range);
  const walker = document.createTreeWalker(pages, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const { parentElement, textContent } = node;
    if (!parentElement?.closest('.columns')) continue;
    // A word that is divided between two lines is marked on both.
    const [divided] = matchesIn(parentElement.dataset.word ?? '', sought);
    const matches = divided
      ? [{ start: 0, end: textContent?.length ?? 0 }]
      : matchesIn(textContent ?? '', sought);
    for (const { start, end } of matches)
      marked.add(
        new StaticRange({
          startContainer: node,
          startOffset: start,
          endContainer: node,
          endOffset: end,
        })
      );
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
  let before = 0;
  for (let word = headword; word < next; word++) {
    const matches = words[word].html ? [] : matchesIn(words[word].text, sought);
    const found = matches.at(match - before);
    if (match < before + matches.length && found)
      return { word, start: found.start, end: found.end };
    before += matches.length;
  }
  return undefined;
}
