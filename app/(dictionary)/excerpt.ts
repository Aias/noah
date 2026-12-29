import { matchesIn, type Sought } from '~/lib/text-index';
import type { FoundHeadword } from '~/lib/types';
import { PARTS, partsOf, textOf, type EntryPart, type Part } from './entry-parts';
import { BOLD, escapeHtml, ITALIC, LANGUAGE, SMALL_CAPS } from './format';
import { attributes } from './styles';

/** What a result shows of an entry, and what it leads to. */
export interface Excerpt {
  html: string;
  /** The number of the meaning that it is from, or an empty text. */
  meaning: string;
  /** The place of its first match among those of the headword. */
  match?: number;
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
  matches: ReturnType<typeof matchesIn>;
}

/** Where the matches of a part start in the whole entry. */
function placesOf({ runs, matches }: Searched): number[] {
  return matches.map(({ start }) => {
    let before = 0;
    const run = runs.find(({ text }) => (before += text.length) > start);
    return run ? run.at + run.text.length - (before - start) : 0;
  });
}

/** The characters of a part from one place to another, with its matches marked. */
function draw({ runs, matches }: Searched, from: number, to: number): string {
  let html = '';
  let at = 0;
  for (const { text, style } of runs) {
    const end = at + text.length;
    const edges = matches.flatMap(({ start, end }) => [start, end]);
    const cuts = [at, from, to, ...edges, end].filter((cut) => cut >= at && cut <= end);
    cuts.sort((a, b) => a - b);
    for (const [i, start] of cuts.slice(0, -1).entries()) {
      if (start < from || start >= to || start === cuts[i + 1]) continue;
      const words = escapeHtml(text.slice(start - at, cuts[i + 1] - at));
      const styled = attributes[style & SHOWN_STYLES];
      const drawn = styled ? `<span${styled}>${words}</span>` : words;
      const isMatch = matches.some((match) => match.start <= start && match.end > start);
      html += isMatch ? `<mark>${drawn}</mark>` : drawn;
    }
    at = end;
  }
  return html;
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
    const [{ start, end }] = part.matches;
    const from = wordAt(part.text, start - PIECE_BEFORE);
    const to = wordAt(part.text, end + PIECE_AFTER);
    if (html || from) html += LEFT_OUT;
    isCut = to > end && to < part.text.trimEnd().length;
    html += draw(part, from, isCut ? to : part.text.length).trim();
  }
  return html + (isCut ? '…' : '');
}

/** Chooses the part of a headword that fits best what a reader looks for. */
export function excerptOf(
  text: string,
  { key, isOwn }: FoundHeadword,
  sought: Sought,
  chosen?: Part
): Excerpt {
  const parts = partsOf(text).map((part): Searched => {
    const text = textOf(part.runs);
    return { ...part, text, matches: matchesIn(text, sought) };
  });
  const says = parts.filter(
    ({ kind, text }) =>
      kind !== 'headword' && /\p{L}{2}/u.test(text) && (!chosen || kind === chosen)
  );
  const first = says.find(({ kind }) => kind === 'definition') ?? says[0];
  const isStart = isOwn && !chosen;
  if (first && (isStart || !says.some(({ matches }) => matches.length)))
    return { html: draw({ ...first, matches: [] }, 0, LENGTH), meaning: '' };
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
    match: parts.flatMap(placesOf).filter((other) => other < place).length,
  };
}
