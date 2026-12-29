import { readFileSync } from 'node:fs';
import { encodeText, levenshtein, loose, tokenAt, type Flat, type PacketEntry } from './lib.ts';

const DENY = new Set([
  'hw',
  'pr',
  'ety',
  'ets',
  'etsep',
  'grk',
  'er',
  'cref',
  'spn',
  'gen',
  'fam',
  'ord',
  'class',
  'phylum',
  'subclass',
  'suborder',
  'subfam',
  'subphylum',
  'asp',
  'wf',
  'plw',
  'pluf',
  'singf',
  'plu',
  'sing',
  'vmorph',
  'amorph',
  'nmorph',
  'conjf',
  'adjf',
  'decf',
  'pos',
  'fld',
  'mark',
  'sn',
  'au',
  'qau',
  'rj',
  'col',
  'mcol',
  'chform',
  'chname',
  'chreact',
  'mathex',
  'fract',
  'ver',
  'wns',
  'person',
  'persfn',
  'country',
  'city',
  'geog',
  'state',
  'river',
  'street',
  'abbr',
  'figref',
  'illust',
  'musfig',
  'table',
  'tr',
  'td',
  'th',
  'pre',
  'row',
  'mtable',
  'matrix',
  'date',
  'sups',
  'subs',
  'exp',
  'fexp',
]);
const ALLOW = new Set([
  'def',
  'cd',
  'note',
  'usage',
  'syn',
  'q',
  'specif',
  'def2',
  'sd',
  'wordforms',
  'altsp',
  'legend',
]);
const INLINE = new Set(['ex', 'xex', 'qex']);
const PROBE = 20;

interface Located {
  rawStart: number;
  rawEnd: number;
  rawOld: string;
  rawNew: string;
  container: string;
  distance: number;
  duplicate: boolean;
  insertion: boolean;
  boundary: boolean;
  edgePunctuation: boolean;
  wordSwap: boolean;
  probeOld: string;
  probeNew: string;
}

const words = (text: string): string[] => loose(text).split(' ').filter(Boolean);
let wordList: Set<string> | undefined;
function isWord(word: string): boolean {
  wordList ??= new Set(
    readFileSync('/usr/share/dict/words', 'utf8')
      .split('\n')
      .map((line) => line.toLowerCase())
  );
  return wordList.has(word);
}

function wordInsertion(before: string, after: string): boolean {
  const oldWords = words(before);
  const newWords = words(after);
  if (newWords.length <= oldWords.length) return false;
  let i = 0;
  for (const word of newWords) if (word === oldWords[i]) i++;
  return i === oldWords.length;
}

function nodeEnd(flat: Flat, offset: number): number {
  let i = tokenAt(flat, offset);
  while (i + 1 < flat.tokens.length && flat.tokens[i + 1].start === flat.tokens[i].end) i++;
  return flat.pos[i + 1];
}

export function locate(
  entry: PacketEntry,
  flat: Flat,
  oldText: string,
  newText: string
): Located | { problem: string; container?: string } {
  const trimmedOld = oldText.trim();
  const leading = oldText.length - oldText.trimStart().length;
  const trailing = oldText.length - oldText.trimEnd().length;
  const replacement = newText
    .slice(Math.min(leading, newText.length), Math.max(0, newText.length - trailing))
    .trim();
  const pattern = new RegExp(
    trimmedOld.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'),
    'g'
  );
  const matches = [...flat.text.matchAll(pattern)];
  if (matches.length !== 1)
    return { problem: matches.length ? `ambiguous(${matches.length})` : 'not-found' };
  const start = matches[0].index ?? 0;
  const matched = matches[0][0];
  const end = start + matched.length;
  let prefix = 0;
  while (
    prefix < matched.length &&
    prefix < replacement.length &&
    matched[prefix] === replacement[prefix]
  )
    prefix++;
  let suffix = 0;
  while (
    suffix < Math.min(matched.length, replacement.length) - prefix &&
    matched[matched.length - 1 - suffix] === replacement[replacement.length - 1 - suffix]
  )
    suffix++;
  const changedOld = matched.slice(prefix, matched.length - suffix);
  const changedNew = replacement.slice(prefix, replacement.length - suffix);
  if (!changedOld && !changedNew) return { problem: 'old-equals-new' };
  const windows: [number, number][] = [[start + prefix, end - suffix]];
  let duplicate = false;
  if (!changedNew) {
    const width = changedOld.length;
    if (matched.slice(prefix - width, prefix) === changedOld) {
      duplicate = true;
      windows.push([start + prefix - width, end - suffix - width]);
    }
    if (matched.slice(prefix + width, prefix + 2 * width) === changedOld) {
      duplicate = true;
      windows.push([start + prefix + width, end - suffix + width]);
    }
  }
  let denied: string | undefined;
  for (const [a, b] of windows) {
    const anchor = b > a ? tokenAt(flat, a) : tokenAt(flat, Math.max(0, a - 1));
    const rawStart = b > a || a === 0 ? flat.tokens[anchor].start : flat.tokens[anchor].end;
    const rawEnd = b > a ? flat.tokens[tokenAt(flat, b - 1)].end : rawStart;
    const rawOld = entry.html.slice(rawStart, rawEnd);
    if (rawOld.includes('<')) continue;
    const ancestors = [...flat.tokens[anchor].ancestors].reverse();
    const deniedHere = ancestors.find((cls) => DENY.has(cls));
    if (deniedHere) {
      denied = deniedHere;
      continue;
    }
    const container = ancestors.find((cls) => ALLOW.has(cls));
    if (!container)
      return { problem: `container:${ancestors[0] ?? 'none'}`, container: ancestors[0] ?? 'none' };
    return {
      rawStart,
      rawEnd,
      rawOld,
      rawNew: encodeText(changedNew),
      container,
      distance: levenshtein(changedOld, changedNew),
      duplicate,
      insertion: wordInsertion(matched, replacement),
      boundary:
        b === a &&
        !/^\s*$/.test(changedNew) &&
        a > 0 &&
        a < flat.text.length &&
        flat.tokens[tokenAt(flat, a - 1)].end !== flat.tokens[tokenAt(flat, a)].start,
      edgePunctuation:
        INLINE.has(ancestors[0] ?? '') &&
        /[^\p{L}\p{N}\s]$/u.test(changedNew) &&
        /^\s*$/.test(flat.text.slice(b, nodeEnd(flat, Math.max(a, 1) - 1))),
      wordSwap:
        words(matched).some((word) => !words(replacement).includes(word)) &&
        words(matched)
          .filter((word) => !words(replacement).includes(word))
          .every(isWord),
      probeOld: matched.slice(Math.max(0, prefix - PROBE), matched.length - suffix + PROBE),
      probeNew: replacement.slice(Math.max(0, prefix - PROBE), replacement.length - suffix + PROBE),
    };
  }
  return denied
    ? { problem: `container:${denied}`, container: denied }
    : { problem: 'spans-markup' };
}
