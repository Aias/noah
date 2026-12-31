import type { MouseEvent } from 'react';
import type { FoundText } from '~/lib/text-index';
import type { FoundEntry, NearHeadword, SearchResult } from '~/lib/types';
import { HEADWORD } from './bookmarks';
import { hrefOf } from './format';
import type { FoundPicture } from './pictures';
import { isPurist } from './purist';
import type { Answers, Question } from './words.worker';

// ─── Search and lookup ───────────────────────────────────

let worker: Worker | undefined;

function ask<Kind extends Question['kind']>(kind: Kind, text: string): Promise<Answers[Kind]> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }: MessageEvent<Answers[Kind]>) => resolve(data);
    const question: Question = { kind, text, isPurist: isPurist() };
    worker ??= new Worker(new URL('./words.worker.ts', import.meta.url));
    worker.postMessage(question, [port2]);
  });
}

/** Starts to load the list of words, which the first search or lookup does otherwise. */
export const loadWords = () => void ask('slugs', '');

export function searchWords(text: string): Promise<FoundEntry[]> {
  return ask('search', text);
}

export function searchPictures(text: string): Promise<FoundPicture[]> {
  return ask('pictures', text);
}

/** Finds the headwords whose entries contain some words. */
export function searchText(text: string): Promise<FoundText> {
  return ask('fullText', text);
}

/** Finds the headwords nearest in meaning to a text, which only the server can. */
export async function searchMeanings(text: string, limit: number): Promise<NearHeadword[]> {
  const response = await fetch(
    `/api/meanings?${new URLSearchParams({ q: text, limit: String(limit) })}`
  );
  if (!response.ok) throw new Error('The server found no meanings');
  return response.json();
}

export function findEntries(slugs: Iterable<string>): Promise<SearchResult[]> {
  return ask('slugs', Array.from(slugs).join(' '));
}

/** The slug of the entry for a word in the text. */
export async function lookupWord(text: string): Promise<string | undefined> {
  return (await ask('lookup', text))?.slug;
}

// ─── Word detection ──────────────────────────────────────

interface WordAtPoint {
  word: string;
  /** Where the word stands: two places or more if it is divided between lines. */
  ranges: Range[];
}

export function getWordAtPoint(x: number, y: number): WordAtPoint | null {
  const word = getNearestWord(x, y);
  const rects = word?.ranges.flatMap((range) => Array.from(range.getClientRects()));
  const isOnWord = rects?.some(
    ({ left, right, top, bottom }) => x >= left && x <= right && y >= top && y <= bottom
  );
  return isOnWord && word ? word : null;
}

function getNearestWord(x: number, y: number): WordAtPoint | null {
  const pos = document.caretPositionFromPoint(x, y);
  if (!pos || pos.offsetNode.nodeType !== Node.TEXT_NODE) return null;
  const textNode = pos.offsetNode;
  const offset = pos.offset;

  // Skip text inside existing links, and headwords, which a click selects instead
  if (textNode.parentElement?.closest(`a, ${HEADWORD}`)) return null;

  const text = textNode.textContent ?? '';

  // Find word boundaries around the offset
  let start = offset;
  let end = offset;

  const isWordChar = (ch: string) => /[a-zA-Z]/.test(ch);

  const { word: divided, index } = textNode.parentElement?.dataset ?? {};
  if (divided) {
    const pieces = document.querySelectorAll(`[data-word="${divided}"][data-index="${index}"]`);
    const ranges = Array.from(pieces, (piece) => {
      const range = document.createRange();
      range.selectNodeContents(piece);
      return range;
    });
    return { word: divided, ranges };
  }

  while (start > 0 && isWordChar(text[start - 1])) start--;
  while (end < text.length && isWordChar(text[end])) end++;

  const word = text.slice(start, end);
  if (word.length < 2) return null;

  const range = document.createRange();
  range.setStart(textNode, start);
  range.setEnd(textNode, end);

  return { word, ranges: [range] };
}

/** Opens the entry for the word that a click hits. */
export async function openWord({ target, clientX, clientY }: MouseEvent): Promise<void> {
  if (target instanceof Element && target.closest('a')) return;
  if (!getSelection()?.isCollapsed) return;
  const hit = getWordAtPoint(clientX, clientY);
  const slug = hit && (await lookupWord(hit.word));
  if (slug) location.assign(hrefOf(slug));
}

// ─── Links ───────────────────────────────────────────────

function wrapInLink(range: Range, slug: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = hrefOf(slug);
  link.dataset.hoverLink = '';
  range.surroundContents(link);
  return link;
}

function unwrap(link: HTMLAnchorElement) {
  const parent = link.parentNode;
  if (!parent) return;
  parent.replaceChild(document.createTextNode(link.textContent ?? ''), link);
  parent.normalize();
}

/** Milliseconds that the pointer stays on a word before it becomes a link. */
export const HOVER_DELAY = 300;

/** Makes the word under the pointer a link to its entry, until the returned function is called. */
export function linkWords(container: HTMLElement): () => void {
  let currentWord = '';
  let links: HTMLAnchorElement[] = [];
  let timer = 0;
  let frame = 0;

  function clear() {
    clearTimeout(timer);
    links.forEach(unwrap);
    links = [];
    currentWord = '';
  }

  function follow({ target, clientX, clientY }: PointerEvent) {
    if (links.some((link) => target instanceof Node && link.contains(target))) return;
    const isText = target instanceof Element && !target.closest('a, button');
    const hit = isText ? getWordAtPoint(clientX, clientY) : null;
    if (hit?.word === currentWord) return;
    clear();
    if (!hit) return;
    currentWord = hit.word;
    timer = window.setTimeout(() => {
      void lookupWord(hit.word).then((slug) => {
        // The ranges collapse when the page is drawn again.
        if (currentWord !== hit.word || !slug || hit.ranges.some(({ collapsed }) => collapsed))
          return;
        links = hit.ranges.map((range) => wrapInLink(range, slug));
      });
    }, HOVER_DELAY);
  }

  function onPointerMove(event: PointerEvent) {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      follow(event);
    });
  }

  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', clear);
  return () => {
    clear();
    cancelAnimationFrame(frame);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', clear);
  };
}
