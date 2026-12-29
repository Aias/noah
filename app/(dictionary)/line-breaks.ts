import {
  headingAt,
  isHeading,
  isInset,
  isSmall,
  kindOf,
  startsParagraph,
  type Chunk,
  type Line,
} from './chunk';
import type { Position } from './place';
import { SMALL_SCALE } from './styles';
import type { Typesetter } from './typesetter';

/** The least ems between a text and its author. */
const AUTHOR_GAP = 0.75;
/** What a space may give up, and what it may gain before the line looks loose, in ems. */
const SHRINK = 0.055;
const STRETCH = 0.155;
/** Lines whose spaces would gain more ems than this end where their text ends. */
const WIDEST_SPACING = 0.85;
/** The least part of its column that the last line of a paragraph should fill. */
const SHORTEST_LAST_LINE = 0.25;
/** What a line costs beside the cube of its looseness, on the scale of TeX's demerits. */
const LINE_COST = 10;
const HYPHEN_COST = 2500;
const SECOND_HYPHEN_COST = 200_000;
const UNEVEN_COST = 3000;
const SHORT_LAST_LINE_COST = 20_000_000;
const AUTHOR_ALONE_COST = 1_000_000;
const OVERFULL_COST = 1e12;

/** A place where a line may end and the next one start, measured along the paragraph. */
interface Break extends Position {
  end: number;
  endSpaces: number;
  start: number;
  startSpaces: number;
  hangingAtEnd: number;
  indent: number;
  hyphen: boolean;
  /** Whether the author of the text comes next. */
  author: boolean;
  /** Whether the author stands before this place. */
  afterAuthor: boolean;
}

/** The best way found to set a paragraph up to a break. */
interface Route {
  at: Break;
  lines: number;
  /** 0 for a tight last line to 3 for a loose one. */
  fit: number;
  cost: number;
  spacing: number;
  authorGap: number;
  before?: Route;
}

/** Rems from the edge of the column to a line of the paragraph that a word belongs to. */
function indentOf(
  chunk: Chunk,
  word: number,
  isFirstLine: boolean,
  { indent }: Typesetter
): number {
  const kind = kindOf(chunk, word);
  if (kind === 'verse' && !isFirstLine) {
    let cell = word;
    while (chunk.before[cell] !== 'paragraph' && chunk.words[cell].cellStart === undefined) cell--;
    return indent * 2 + (chunk.words[cell].cellStart ?? 0);
  }
  if (isInset(kind)) return kind === 'legend' && isFirstLine ? 0 : indent;
  return isFirstLine && kind !== 'rest' && !isHeading(kind) ? indent : 0;
}

/** The places from `from` to the end of its paragraph where a line may break. */
function breaksFrom(chunk: Chunk, from: Position, typesetter: Typesetter): Break[] {
  const { words, before } = chunk;
  let later = indentOf(chunk, from.word, false, typesetter);
  const indent = startsParagraph(chunk, from)
    ? indentOf(chunk, from.word, true, typesetter)
    : later;
  const small = isSmall(chunk, from);
  let afterAuthor = false;
  const breaks: Break[] = [];
  let x = 0;
  let spaces = 0;
  let index = from.word;
  for (; index < words.length; index++) {
    const word = words[index];
    const first = index === from.word;
    if (!first && before[index] === 'paragraph') break;
    if (word.cellStart !== undefined) later = indentOf(chunk, index, false, typesetter);
    const previous = words[index - 1];
    const end = x;
    const endSpaces = spaces;
    const isAuthor = before[index] === 'author';
    if (!first && isAuthor) x += AUTHOR_GAP * typesetter.size;
    else if (!first && (before[index] === 'space' || before[index] === 'tie')) {
      x += typesetter.spaceBefore(word, previous, small);
      spaces++;
    }
    if (first || isAuthor || before[index] === 'space' || before[index] === 'break')
      breaks.push({
        word: index,
        offset: first ? from.offset : 0,
        end,
        endSpaces,
        start: x,
        startSpaces: spaces,
        hangingAtEnd: first ? 0 : previous.hangingAtEnd,
        indent: (first ? indent : later) - (first && from.offset ? 0 : word.hangingAtStart),
        hyphen: before[index] === 'break',
        author: isAuthor,
        afterAuthor,
      });
    afterAuthor ||= isAuthor;
    const divided = first ? from.offset : 0;
    const { widthAfter: textWidth } = word.divisions.find((at) => at.characters === divided) ?? {
      widthAfter: word.width,
    };
    for (const { characters, widthBefore, widthAfter } of word.divisions)
      if (characters > divided)
        breaks.push({
          word: index,
          offset: characters,
          end: x + widthBefore - (word.width - textWidth),
          endSpaces: spaces,
          start: x + textWidth - widthAfter,
          startSpaces: spaces,
          hangingAtEnd: typesetter.word('-', word.style).hangingAtEnd,
          indent: later,
          hyphen: true,
          author: false,
          afterAuthor,
        });
    x += textWidth;
  }
  breaks.push({
    word: index,
    offset: 0,
    end: x,
    endSpaces: spaces,
    start: x,
    startSpaces: spaces,
    hangingAtEnd: words[index - 1].hangingAtEnd,
    indent: 0,
    hyphen: false,
    author: false,
    afterAuthor,
  });
  return breaks;
}

/**
 * Breaks the rest of a paragraph where its lines come out most even, by the method of Knuth and
 * Plass. The lines of a heading come out about as long as each other, and those of verse and tables
 * end where their text ends. The first `narrowLines` lines are `narrowWidth` wide. A line ends at
 * `until` if that is a place in the paragraph, and the lines after it are left out.
 */
export function planLines(
  chunk: Chunk,
  from: Position,
  width: number,
  narrowLines: number,
  narrowWidth: number,
  until: Position | undefined,
  typesetter: Typesetter
): Line[] {
  const [first, ...breaks] = breaksFrom(chunk, from, typesetter);
  const size = typesetter.size * (isSmall(chunk, from) ? SMALL_SCALE : 1);
  const heading = headingAt(chunk, from);
  const isVerse = kindOf(chunk, from.word) === 'verse';
  const cut = breaks.findIndex(
    ({ word, offset }) => word === until?.word && offset === until.offset
  );
  const final = cut < 0 ? breaks.length - 1 : cut;
  let routes: Route[] = [{ at: first, lines: 0, fit: 1, cost: 0, spacing: 0, authorGap: 0 }];
  for (const [index, at] of breaks.slice(0, final + 1).entries()) {
    const last = index === breaks.length - 1 || at.author;
    const best = new Map<number, Route>();
    const open: Route[] = [];
    for (const before of routes) {
      const { at: start, lines } = before;
      const column = lines < narrowLines ? narrowWidth : width;
      const length = at.end - start.start;
      const room = column + at.hangingAtEnd - start.indent - length;
      const spaces = at.endSpaces - start.startSpaces;
      const spacing = room / Math.max(spaces, 0.01) / size;
      if (spacing < -SHRINK) continue;
      open.push(before);
      const looseness = Math.min(spacing, WIDEST_SPACING * (1 + (2 * room) / column));
      let ratio = last ? 0 : looseness / STRETCH;
      if (spacing < 0) ratio = -spacing / SHRINK;
      else if (heading) ratio = room / column;
      const fit = spacing < 0 && ratio > 0.5 ? 0 : ratio <= 0.5 ? 1 : ratio <= 1 ? 2 : 3;
      let cost = before.cost + (LINE_COST + 100 * ratio ** 3) ** 2;
      if (Math.abs(fit - before.fit) > 1) cost += UNEVEN_COST;
      if (at.hyphen) cost += start.hyphen ? SECOND_HYPHEN_COST : HYPHEN_COST;
      const shortest = SHORTEST_LAST_LINE * column;
      if (start.author || at.author) cost += AUTHOR_ALONE_COST / 2;
      if (last && lines && !start.author && length < shortest)
        cost += SHORT_LAST_LINE_COST * (1.2 - length / shortest);
      const key = Math.min(lines, narrowLines) * 4 + fit;
      if (cost < (best.get(key)?.cost ?? Infinity))
        best.set(key, {
          at,
          lines: lines + 1,
          fit,
          cost,
          spacing:
            spacing > WIDEST_SPACING || ((last || isVerse) && spacing > 0) ? 0 : spacing * size,
          authorGap: start.author
            ? Math.max(0, room)
            : at.afterAuthor && !start.afterAuthor
              ? AUTHOR_GAP * typesetter.size + Math.max(0, room)
              : 0,
          before,
        });
    }
    if (!open.length) {
      const before = cheapest(routes);
      best.set(0, {
        at,
        lines: before.lines + 1,
        fit: 1,
        cost: before.cost + OVERFULL_COST,
        spacing: 0,
        authorGap: 0,
        before,
      });
    }
    routes = index === final ? [...best.values()] : [...open, ...best.values()];
  }
  const lines: Line[] = [];
  for (let route = cheapest(routes); route.before; route = route.before)
    lines.push({
      start: route.before.at,
      end: route.at,
      spacing: route.spacing,
      indent: route.before.at.indent + (route.before.at.author ? route.authorGap : 0),
      authorGap: route.before.at.author ? 0 : route.authorGap,
      height: Math.max(
        0,
        ...chunk.words.slice(route.before.at.word, route.at.word).map(({ height = 0 }) => height)
      ),
    });
  return lines.reverse();
}

function cheapest(routes: ReadonlyArray<Route>): Route {
  return routes.reduce((best, route) => (route.cost < best.cost ? route : best));
}
