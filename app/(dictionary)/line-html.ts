import { isSmall, type Chunk, type Line, type Word } from './chunk';
import { ACCENT, escapeHtml, hrefOf, OVERLINE, SMALL } from './format';
import { attributes } from './styles';

/** Rems of a line of a caption. */
export const CAPTION_LINE_HEIGHT = 0.8125;

/** Draws a line of a chunk. */
export function lineHtml(chunk: Chunk, line: Line): string {
  const { words, before, links, outlined } = chunk;
  const { start, end, authorGap } = line;
  const inherited = isSmall(chunk, start) ? SMALL : 0;
  let html = '';
  let run = '';
  let runStyle = 0;
  let runSlug = '';
  const finish = () => {
    html += styledHtml(run, runStyle, runSlug);
    run = '';
  };
  for (let index = start.word; index < end.word + (end.offset ? 1 : 0); index++) {
    const { text: whole, style: sized, html: sign } = words[index];
    const style = sign ? runStyle : sized & ~inherited;
    const slug = links.get(index) ?? '';
    const divided = end.offset && index === end.word;
    const from = index === start.word ? start.offset : 0;
    const text =
      from || divided
        ? pieceOf(whole, index, from, divided ? end.offset : whole.length)
        : escapeHtml(whole);
    const isOutlined = !sign && outlined && index >= outlined.word && index <= outlined.last;
    const spaced = before[index] === 'space' || before[index] === 'tie';
    let space = index > start.word && spaced ? ' ' : '';
    if ((style ^ runStyle) & (OVERLINE | ACCENT)) {
      finish();
      html += endsOf(runStyle) + space;
      if (style & ACCENT) html += quotationMark(words, index, line);
      if (style & OVERLINE)
        html +=
          '<span class="bg-[linear-gradient(currentColor,currentColor)] bg-size-[100%_1px] bg-position-[0_4%] bg-no-repeat">';
      runStyle = style;
      space = '';
    }
    if (index > start.word && before[index] === 'author') {
      finish();
      html += `<span class="inline-block" style="width:${authorGap}rem"> </span>`;
    }
    if (isOutlined) {
      finish();
      const isLast = index === end.word - (end.offset ? 0 : 1);
      const letters = {
        start: index === outlined.word ? outlined.start : index === start.word ? 0 : undefined,
        end: index === outlined.last ? outlined.end : isLast ? whole.length : undefined,
      };
      html += space + outlinedHtml(whole, text, letters, (text) => styledHtml(text, style, slug));
    } else if (sign) {
      finish();
      html += space + styledHtml(sign, 0, slug);
    } else if (style === runStyle && slug === runSlug) run += space + text;
    else {
      finish();
      html += space;
      run = text;
      runStyle = style;
      runSlug = slug;
    }
  }
  finish();
  return html + endsOf(runStyle);
}

/** Draws the lines of a caption, whose spaces shrink to fit but never grow. */
export function captionHtml(caption: Chunk, lines: ReadonlyArray<Line>): string {
  return lines
    .map(
      (line) =>
        `<div style="word-spacing:${Math.min(0, line.spacing)}rem">${lineHtml(caption, line)}</div>`
    )
    .join('');
}

/** Draws text in its style, with its link. */
function styledHtml(text: string, style: number, slug: string): string {
  if (!text) return '';
  const styled = attributes[style];
  if (!slug) return styled ? `<span${styled}>${text}</span>` : text;
  const href = slug.startsWith('/pronunciation') ? slug : hrefOf(slug);
  return `<a href="${href}"${styled}>${text}</a>`;
}

/** Draws a word of the match with an outline, or the part of it on this line, and the letters around the match. The outline starts or ends here if there is a letter for that. */
function outlinedHtml(
  word: string,
  part: string,
  { start, end }: { start?: number; end?: number },
  draw: (text: string) => string
): string {
  const isWhole = part === escapeHtml(word);
  const cut = (from: number, to?: number) => draw(isWhole ? escapeHtml(word.slice(from, to)) : '');
  return (
    (start === undefined ? '' : `${cut(0, start)}<span class="outlined">`) +
    (isWhole ? cut(start ?? 0, end) : draw(part)) +
    (end === undefined ? '' : `</span>${cut(end)}`)
  );
}

/** Closes the elements that contain runs of more than one style. */
function endsOf(style: number): string {
  return (style & OVERLINE ? '</span>' : '') + (style & ACCENT ? '</mark>' : '');
}

/** Opens the part in a line of a quotation from the author shown, and tells whether it starts and ends there. */
function quotationMark(words: ReadonlyArray<Word>, index: number, { start, end }: Line): string {
  const isQuoted = (at: number) => (words[at]?.style & ACCENT) > 0;
  const isFirst = index > start.word || (!start.offset && !isQuoted(index - 1));
  let last = index;
  while (isQuoted(last + 1)) last++;
  return `<mark${isFirst ? ' data-first' : ''}${last < end.word ? ' data-last' : ''}>`;
}

/** The part of a divided word on one line. Its letters name the whole word, for a click to look up. */
function pieceOf(text: string, index: number, from: number, to: number): string {
  const runs = Array.from(text.matchAll(/[a-z]+|[^a-z]+/gi), ({ 0: run, index: at }) => {
    const part = run.slice(Math.max(0, from - at), Math.max(0, to - at));
    return part && part !== run && /^[a-z]/i.test(run)
      ? `<span data-word="${run}" data-index="${index}">${part}</span>`
      : escapeHtml(part);
  });
  return runs.join('') + (to < text.length ? '-' : '');
}
