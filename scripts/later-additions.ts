import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';
import type { CheerioOptions } from 'cheerio';
import type { AnyNode, Text } from 'domhandler';
import { type DictionaryEntry, LATER_TITLE, type LexicalBlock } from '../app/lib/types';
import { LATER_ADDITIONS_FILE } from './dictionary-source';

const MARKED_CATEGORIES = new Set(['wordnet', 'gcide-editor', 'later-unattributed']);
const LOAD_OPTIONS: CheerioOptions = {
  xml: { xmlMode: false, recognizeSelfClosing: true, encodeEntities: 'utf8' },
};

export interface LaterAddition {
  scope: 'entry' | 'span';
  text: string | null;
  owner: string | null;
}

type Slot = { path: string } & (
  | { html: string; write: (html: string) => void }
  | { text: string; flag: () => void }
);

interface Token {
  word: string;
  start: number;
  end: number;
  slot: number;
}

export function readLaterAdditions(): Map<string, LaterAddition[]> {
  const rows = new Map<string, LaterAddition[]>();
  for (const line of readFileSync(LATER_ADDITIONS_FILE, 'utf8').split('\n')) {
    if (!line) continue;
    const row: unknown = JSON.parse(line);
    if (
      row === null ||
      typeof row !== 'object' ||
      !('key' in row && typeof row.key === 'string') ||
      !('category' in row && typeof row.category === 'string') ||
      !('scope' in row && (row.scope === 'entry' || row.scope === 'span')) ||
      'later' in row ||
      !MARKED_CATEGORIES.has(row.category)
    )
      continue;
    const text = 'text' in row && typeof row.text === 'string' ? row.text : null;
    const owner = 'owner' in row && typeof row.owner === 'string' ? row.owner : null;
    rows.set(row.key, [...(rows.get(row.key) ?? []), { scope: row.scope, text, owner }]);
  }
  return rows;
}

function stream($: cheerio.CheerioAPI) {
  let text = '';
  const origins: Array<{ node: Text; start: number; end: number } | null> = [];
  const visit = (node: AnyNode) => {
    if (node.type === 'text') {
      let offset = 0;
      for (const char of node.data) {
        for (const piece of char
          .normalize('NFKD')
          .toLowerCase()
          .replace('æ', 'ae')
          .replace('œ', 'oe')) {
          text += piece;
          origins.push({ node, start: offset, end: offset + char.length });
        }
        offset += char.length;
      }
    } else if ('children' in node) {
      const inline =
        node.type === 'tag' && (node.name === 'sub' || node.name === 'sup') && !node.attribs.class;
      const gap = () => {
        if (inline) return;
        text += ' ';
        origins.push(null);
      };
      gap();
      for (const child of node.children) visit(child);
      gap();
    }
  };
  for (const node of $.root().contents()) visit(node);
  return { text, origins };
}

const tokenize = (text: string) =>
  [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({
    word: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }));

export function words(html: string): string[] {
  return tokenize(stream(cheerio.load(html, LOAD_OPTIONS, false)).text).map(({ word }) => word);
}

function matchEnd(owned: ReadonlyArray<Token>, from: number, span: ReadonlyArray<string>): number {
  return span.every((word, index) => owned[from + index]?.word === word)
    ? from + span.length
    : from;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function* blockSlots(blocks: ReadonlyArray<LexicalBlock>, path: string): Generator<Slot> {
  for (const [index, block] of blocks.entries()) {
    const at = `${path}/${index}`;
    if (block.kind === 'sense')
      yield { path: `${at}/number`, text: block.number, flag: () => (block.numberLater = true) };
    if ('html' in block)
      yield {
        path: at,
        html: block.html,
        write: (html) => (block.html = html),
      };
    if (block.kind === 'quotation')
      for (const author of block.authors)
        yield {
          path: `${at}/authors`,
          text: author,
          flag: () => (block.later = true),
        };
    if (block.kind === 'compound')
      yield {
        path: `${at}/headwords`,
        html: block.headwordHtml,
        write: (html) => (block.headwordHtml = html),
      };
    if ('content' in block) yield* blockSlots(block.content, `${at}/content`);
  }
}

function* entrySlots(entry: DictionaryEntry): Generator<Slot> {
  for (const [index, homograph] of entry.homographs.entries()) {
    for (const [part, header] of homograph.header.entries()) {
      const path = `/homographs/${index}/header/${part}`;
      if ('html' in header)
        yield {
          path,
          html: header.html,
          write: (html) => (header.html = html),
        };
      else yield { path, text: header.text, flag: () => (header.later = true) };
    }
    yield* blockSlots(homograph.content, `/homographs/${index}/content`);
  }
}

export function markLaterAdditions(
  entry: DictionaryEntry,
  rows: ReadonlyArray<LaterAddition>
): LaterAddition[] {
  if (rows.some((row) => row.scope === 'entry')) entry.later = true;
  const slots = [...entrySlots(entry)].map((slot) => {
    const $ = cheerio.load('html' in slot ? slot.html : escapeHtml(slot.text), LOAD_OPTIONS, false);
    return { slot, $, ...stream($) };
  });
  const tokens: Token[] = slots.flatMap((item, slot) =>
    tokenize(item.text).map((token) => ({ ...token, slot }))
  );
  const covered = new Set<Token>();
  const ranges = new Map<Text, Array<[number, number]>>();
  const groups = new Map<string, LaterAddition[]>();
  const placed = new Map<string, Token[]>();
  for (const row of rows)
    if (row.scope === 'span' && row.owner !== null && row.text !== null)
      groups.set(`${row.owner}\n${row.text}`, [
        ...(groups.get(`${row.owner}\n${row.text}`) ?? []),
        row,
      ]);
  for (const [group, { length: count }] of groups) {
    const [path, text] = group.split('\n');
    const owner = path.replace(/\/alternateHeadwords(?:\/\d+)?$/, '/header');
    const span = words(text);
    const owned = tokens.filter(({ slot }) => {
      const at = slots[slot].slot.path;
      return at === owner || at.startsWith(`${owner}/`);
    });
    const matches: Array<[Token, Token]> = [];
    for (let from = 0; from < owned.length; from++) {
      const to = matchEnd(owned, from, span);
      if (to === from) continue;
      matches.push([owned[from], owned[to - 1]]);
      from = to - 1;
    }
    if (matches.length !== count) continue;
    placed.set(group, []);
    for (const [start, end] of matches) {
      const first = tokens.indexOf(start);
      const last = tokens.indexOf(end);
      for (let index = first; index <= last; index++) {
        const token = tokens[index];
        const { origins } = slots[token.slot];
        const next = tokens[index + 1];
        const from = index > first && tokens[index - 1].slot !== token.slot ? 0 : token.start;
        const to =
          index === last ? token.end : next.slot === token.slot ? next.start : origins.length;
        covered.add(token);
        placed.get(group)?.push(token);
        for (const origin of origins.slice(from, to)) {
          if (origin)
            ranges.set(origin.node, [
              ...(ranges.get(origin.node) ?? []),
              [origin.start, origin.end],
            ]);
        }
      }
    }
  }
  const flagged = new Set<number>();
  for (const [index, { slot, $ }] of slots.entries()) {
    if ('flag' in slot) {
      const own = tokens.filter((token) => token.slot === index);
      if (own.length && own.every((token) => covered.has(token))) {
        slot.flag();
        flagged.add(index);
      }
      continue;
    }
    let touched = false;
    $.root()
      .find('*')
      .addBack()
      .contents()
      .each((_, node) => {
        const list = node.type === 'text' ? ranges.get(node) : undefined;
        if (node.type !== 'text' || !list) return;
        const runs = list
          .sort(([a], [b]) => a - b)
          .reduce<Array<[number, number]>>((merged, [from, to]) => {
            const previous = merged.at(-1);
            if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
            else merged.push([from, to]);
            return merged;
          }, []);
        let html = '';
        let cursor = 0;
        for (const [from, to] of runs) {
          html += `${escapeHtml(node.data.slice(cursor, from))}<span class="later" title="${LATER_TITLE}">${escapeHtml(node.data.slice(from, to))}</span>`;
          cursor = to;
        }
        $(node).replaceWith(html + escapeHtml(node.data.slice(cursor)));
        touched = true;
      });
    if (touched) slot.write($.html());
  }
  return [...groups].flatMap(([group, members]) =>
    placed.get(group)?.some(({ slot }) => !('flag' in slots[slot].slot) || flagged.has(slot))
      ? []
      : members
  );
}
