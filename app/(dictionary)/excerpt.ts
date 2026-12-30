import { matchesIn, termsIn, type Sought, type Term } from '~/lib/text-index';
import type { FoundHeadword } from '~/lib/types';
import {
  definitionsIn,
  hasWord,
  PARTS,
  partsOf,
  textOf,
  type EntryPart,
  type Part,
} from './entry-parts';
import { BOLD, escapeHtml, ITALIC, LANGUAGE, SMALL_CAPS } from './format';
import type { FoundMatch } from './found-marks';
import { attributes } from './styles';

/** What a result shows of an entry, and what it leads to. */
export interface Excerpt {
  html: string;
  /** The number of the meaning that it is from, or an empty text. */
  meaning: string;
  /** What to outline of it on the page. */
  match?: FoundMatch;
}

/** Characters that surely fit in two lines after a headword, and about how many are more than enough. */
const ROOM = 100;
const LENGTH = 220;
/** Characters before the first match of an excerpt that starts near it. */
const BEFORE = 40;
/** The same for pieces from different parts of an entry, and characters after the match. */
const PIECE_BEFORE = 15;
const PIECE_AFTER = 30;
const LEFT_OUT = ' … ';
const SHOWN_STYLES = ITALIC | BOLD | SMALL_CAPS | LANGUAGE;

interface Searched extends EntryPart {
  text: string;
  /** The words that a search looked for. */
  matches: Term[];
  /** What to mark: the matches, with those in a row as one. */
  marks: Array<Record<'start' | 'end', number>>;
}

/** The parts of a headword with the matches in each. */
function searchedParts(text: string, sought: Sought): Searched[] {
  return partsOf(text).map((part) => {
    const text = textOf(part.runs);
    const found = matchesIn(text, sought);
    const marks = found.map(({ first, last }) => ({ start: first.start, end: last.end }));
    return { ...part, text, matches: found.flatMap(({ words }) => words), marks };
  });
}

/** Where the matches of a part start in the whole entry. */
function placesOf({ runs, matches }: Searched): number[] {
  return matches.map(({ start }) => {
    let before = 0;
    const run = runs.find(({ text }) => (before += text.length) > start);
    return run ? run.at + run.text.length - (before - start) : 0;
  });
}

/** The characters of a part from one place to another. */
function draw({ runs, marks }: Pick<Searched, 'runs' | 'marks'>, from: number, to: number): string {
  let html = '';
  let isMarked = false;
  let at = 0;
  for (const { text, style } of runs) {
    const end = at + text.length;
    const edges = marks.flatMap(({ start, end }) => [start, end]);
    const cuts = [at, from, to, ...edges, end].filter((cut) => cut >= at && cut <= end);
    cuts.sort((a, b) => a - b);
    for (const [i, start] of cuts.slice(0, -1).entries()) {
      if (start < from || start >= to || start === cuts[i + 1]) continue;
      const words = escapeHtml(text.slice(start - at, cuts[i + 1] - at));
      const styled = attributes[style & SHOWN_STYLES];
      const isMatch = marks.some((mark) => mark.start <= start && mark.end > start);
      if (isMatch !== isMarked) html += isMatch ? '<mark>' : '</mark>';
      isMarked = isMatch;
      html += styled ? `<span${styled}>${words}</span>` : words;
    }
    at = end;
  }
  return html + (isMarked ? '</mark>' : '');
}

/** The start of the word that a character is in. */
function wordAt(text: string, at: number): number {
  return at <= 0 ? 0 : text.lastIndexOf(' ', at) + 1;
}

/** Draws the start of a part, or what is around its matches if the reader wouldn't see all of them. */
function drawPart(part: Searched, { stems }: Sought, room: number): string {
  const { text, matches } = part;
  const first = matches.at(0)?.start ?? 0;
  const seen = Math.max(
    ...stems.map((stem) => matches.find((match) => match.stems.includes(stem))?.end ?? 0)
  );
  const from = seen <= room ? 0 : wordAt(text, first - BEFORE);
  return (from ? LEFT_OUT : '') + draw(part, from, from + LENGTH);
}

/** Draws what is around the first match in each of some parts. */
function drawPieces(parts: ReadonlyArray<Searched>): string {
  let html = '';
  let isCut = false;
  for (const part of parts) {
    const [{ start, end }] = part.marks;
    const from = wordAt(part.text, start - PIECE_BEFORE);
    const to = wordAt(part.text, end + PIECE_AFTER);
    if (html || from) html += LEFT_OUT;
    isCut = to > end && to < part.text.trimEnd().length;
    html += draw(part, from, isCut ? to : part.text.length).trim();
  }
  return html + (isCut ? '…' : '');
}

/** The match at a place of an entry, counted from its start. */
function matchAt(place: number, parts: ReadonlyArray<Searched>, sought: Sought): FoundMatch {
  return { sought, match: parts.flatMap(placesOf).filter((other) => other < place).length };
}

/** Chooses the part of a headword that fits best what a reader looks for. */
export function excerptOf(
  text: string,
  { key, isOwn }: FoundHeadword,
  sought: Sought,
  chosen?: Part
): Excerpt {
  const parts = searchedParts(text, sought);
  const says = parts.filter(
    ({ kind, text }) => kind !== 'headword' && hasWord(text) && (!chosen || kind === chosen)
  );
  const first = says.find(({ kind }) => kind === 'definition') ?? says[0];
  const isStart = isOwn && !chosen;
  if (first && (isStart || !says.some(({ matches }) => matches.length)))
    return { html: draw({ ...first, marks: [] }, 0, LENGTH), meaning: '' };
  const has = (stem: string) => (part: Searched) =>
    part.matches.some(({ stems }) => stems.includes(stem));
  const whole = says.filter((part) => sought.stems.every((stem) => has(stem)(part)));
  const [best] = [...PARTS, 'note'].flatMap(
    (kind) => whole.find((part) => part.kind === kind) ?? []
  );
  const firsts = sought.stems.map((stem) => says.find(has(stem)));
  const pieces = says.filter((part) => firsts.includes(part));
  const shown = best ?? pieces[0];
  if (!shown) return { html: '', meaning: '' };
  const [place] = placesOf(shown);
  return {
    html: best ? drawPart(best, sought, ROOM - key.length) : drawPieces(pieces),
    meaning: shown.meaning,
    match: matchAt(place, parts, sought),
  };
}

/** Shows a definition of a headword from its start. The first word of one that has no number is outlined on the page. */
export function excerptOfDefinition(text: string, definition: string): Excerpt {
  const definitions = definitionsIn(text);
  const at = definitions.findIndex(({ runs }) => textOf(runs).trim() === definition);
  const { runs, meaning } = definitions[Math.max(0, at)];
  const said = textOf(runs);
  const html = draw({ runs, marks: [] }, 0, LENGTH);
  const [first] = termsIn(said);
  if (meaning || at <= 0) return { html, meaning };
  const sought = { stems: first.stems, abbreviations: {} };
  const parts = searchedParts(text, sought);
  const shown = parts.find((part) => part.runs[0].at === runs[0].at);
  const [place] = shown ? placesOf(shown) : [0];
  return { html, meaning, match: matchAt(place, parts, sought) };
}
