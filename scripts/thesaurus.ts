import type { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as cheerio from 'cheerio';
import { headwordId } from '../app/(dictionary)/format';
import { normalizeLookup } from '../app/lib/lookup';
import type {
  DictionaryEntry,
  LexicalBlock,
  Synonym,
  Synonyms,
  SynonymSource,
} from '../app/lib/types';

const SOURCES = join(import.meta.dir, '..', 'src');
/** Synonyms of a headword that the books leave without this many are filled with the nearest in meaning. */
const FEW = 3;
/** Words that say how a definition begins and not what it means. */
const LEAD =
  /^(?:(?:to be|to|an?|the|hence|or|and|also|as|specifically|figuratively|fig|properly|in general|especially)\b[,:]? *)+/i;
/** The accents of a headword as it is printed, and the sign of a foreign word. */
const MARKS = /[′ˊ″‖]/g;
/** Definitions that only name another headword. */
const POINTER =
  /^(?:See|Same as|An? (?:old|obsolete|variant|earlier|corrupt|contracted) (?:form|spelling) of|A contraction of|A corruption of) /;
/** How much each source counts toward the order of the list. */
const WEIGHTS: Record<SynonymSource, number> = {
  list: 4,
  definition: 4,
  soule: 3,
  ordway: 2,
  entry: 1,
  nearest: 0,
};

type Speech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'other';

interface Headword {
  key: string;
  slug: string;
  word: string;
  speeches: Set<Speech>;
  isLater: boolean;
  content: ReadonlyArray<LexicalBlock>;
  /** The words of its definitions and lists of synonyms. */
  text: ReadonlySet<string>;
}

interface Item {
  text: string;
  isLater: boolean;
}

interface Statement {
  items: Item[];
  source: 'list' | 'definition';
  sense?: string;
  label?: string;
  subject?: string;
}

function speechesOf(partOfSpeech: string): Set<Speech> {
  const names = partOfSpeech.toLowerCase();
  const speeches = new Set<Speech>();
  if (/\badverb|\bad\./.test(names)) speeches.add('adverb');
  if (/adjective|participial|^a\.|p\. a\./.test(names)) speeches.add('adjective');
  if (/\bverb|\bv\./.test(names)) speeches.add('verb');
  if (/noun|^n\b/.test(names)) speeches.add('noun');
  if (!speeches.size) speeches.add('other');
  return speeches;
}

// ─── What an entry says ──────────────────────────────────

/** The text of a block without its examples. Words added after 1913 stand between two marks. */
function plain(html: string): string {
  const $ = cheerio.load(html, null, false);
  $('.as, .ex, .fld, .mark, .spn').remove();
  $('.later').each((_, element) => void $(element).prepend('\uE0F1').append('\uE0F2'));
  return $.root().text().replace(/\s+/g, ' ').trim();
}

/** The text of a label that has a class, such as "[Obs.]" or "(Naut.)". */
function labelText(label: LexicalBlock | undefined, name: string): string | undefined {
  if (label?.kind !== 'label' || !label.html.includes(`class="${name}"`)) return undefined;
  return plain(label.html.replaceAll(`class="${name}"`, '')).replace(/[[\]\uE0F1\uE0F2]/g, '');
}

function split(text: string, separator: RegExp): Item[] {
  let isLater = false;
  return text.split(separator).map((part) => {
    const starts = part.includes('\uE0F1');
    const item = { text: part.replace(/[\uE0F1\uE0F2]/g, '').trim(), isLater: isLater || starts };
    isLater =
      part.lastIndexOf('\uE0F1') > part.lastIndexOf('\uE0F2') ||
      (isLater && !part.includes('\uE0F2'));
    return item;
  });
}

/**
 * The words that a definition gives as its meaning, such as "bold; courageous; daring". Those of
 * "the common, or harbor, porpoise" describe its last word.
 */
function* definitionItems(html: string, isWord: (text: string) => boolean): Generator<Item> {
  const text = plain(html)
    .replace(/\bCf\. [^.]+\.?/g, '')
    .replace(/\bpert\./g, 'pertaining');
  const pointed = text.replace(POINTER, '');
  if (pointed !== text) {
    const items = split(pointed, /,? and |,? or |[,;.]/).filter(({ text }) => text);
    if (items.every(({ text }) => isWord(text))) yield* items;
    return;
  }
  for (const clause of split(text, /[;.:]|—/)) {
    if (/, or [^,]+, [^,]+$/.test(clause.text)) continue;
    const words = split(clause.text, /, (?:or |and )?| or /).map(({ text }) => ({
      text: text.replace(LEAD, ''),
      isLater: clause.isLater,
    }));
    if (words.every(({ text }) => isWord(text))) yield* words;
  }
  for (const [, name] of html.matchAll(/<span class="altname">([^<]+)<\/span>/g))
    yield { text: name, isLater: false };
}

function wordsOf(blocks: ReadonlyArray<LexicalBlock>): string[] {
  return blocks.flatMap((block) => {
    if (block.kind === 'sense' || block.kind === 'section') return wordsOf(block.content);
    if (block.kind !== 'definition' && block.kind !== 'synonyms') return [];
    return (
      block.html
        .replace(/<[^>]+>/g, '')
        .toLowerCase()
        .match(/[\p{L}-]{3,}/gu) ?? []
    );
  });
}

function listItems(html: string): Item[] {
  return split(
    plain(html).replace(/^[\s\uE0F1]*Syn\.?[\s\uE0F2]*(?:—|-)*/, ''),
    /[;,.]|\bSee(?: also)?\b/
  )
    .map((item) => ({ ...item, text: item.text.replace(LEAD, '') }))
    .filter(({ text }) => /^\p{L}/u.test(text) && text.split(' ').length <= 5 && text !== 'etc');
}

/** The words that a comparison of synonyms is about, which it names first. */
function comparedItems(html: string): Item[] {
  const [heading] = html.split(/\.(?:\s|<\/)/);
  return Array.from(heading.matchAll(/<a class="er"[^>]*>([^<]+)<\/a>/g), ([, text]) => ({
    text,
    isLater: false,
  }));
}

function* statements(
  blocks: ReadonlyArray<LexicalBlock>,
  isWord: (text: string) => boolean,
  sense?: string,
  outerSubject?: string
): Generator<Statement> {
  let subject = outerSubject;
  for (const [index, block] of blocks.entries()) {
    subject = labelText(block, 'fld')?.replace(/[()]/g, '') ?? subject;
    if (block.kind === 'sense')
      yield* statements(block.content, isWord, sense ?? block.number.replace(/\.$/, ''), subject);
    else if (block.kind === 'section') yield* statements(block.content, isWord, sense, subject);
    else if (block.kind === 'synonyms')
      yield {
        items: listItems(block.html),
        source: 'list',
        sense: block.ownerSense?.replace(/\.$/, '') ?? sense,
        subject,
      };
    else if (block.kind === 'usage')
      yield { items: comparedItems(block.html), source: 'list', subject };
    else if (block.kind === 'definition') {
      const label = blocks
        .slice(index + 1)
        .find((next) => next.kind !== 'text' && next.kind !== 'figure');
      yield {
        items: Array.from(definitionItems(block.html, isWord)),
        source: 'definition',
        sense,
        label: labelText(label, 'mark')?.split(/[,;(]/)[0].trim(),
        subject,
      };
    }
  }
}

function* opposites(blocks: ReadonlyArray<LexicalBlock>): Generator<string> {
  for (const block of blocks)
    if (block.kind === 'sense' || block.kind === 'section') yield* opposites(block.content);
    else if (block.kind === 'definition')
      for (const [, word] of block.html.matchAll(/<span class="ant">([^<]+)<\/span>/g)) yield word;
}

// ─── The two books ───────────────────────────────────────

interface Lemma {
  word: string;
  partOfSpeech?: string;
  senses?: string[];
  synonyms?: string;
  opposites?: string;
}

/** What a model made of the likeness between a headword and other words. */
interface Judged {
  key: string;
  /** The nearest words in meaning that could replace it. */
  nearest?: string[];
  /** The nearest that could not. */
  related?: string[];
  /** Words that its definition names without meaning the same. */
  apart?: string[];
}

function readLines<T>(file: string): T[] {
  return readFileSync(join(SOURCES, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function lemmaItems(text = ''): string[] {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .split(/[,;.]/)
    .map((item) => item.trim().replace(LEAD, ''))
    .filter((item) => /^\p{L}[\p{L}\p{M} '’-]+$/u.test(item) && !/^see\b/i.test(item));
}

// ─── The thesaurus ───────────────────────────────────────

/** The synonyms of each headword that has any, by the id of the headword. */
export function buildThesaurus(db: Database): Map<string, Synonyms> {
  const names = new Map(
    db
      .query<{ name: string; slug: string }, []>(
        'SELECT aliases.normalized_key AS name, slug FROM aliases JOIN entries USING (key)'
      )
      .all()
      .map(({ name, slug }) => [name, slug] as const)
  );
  const slugOf = (text: string) => names.get(normalizeLookup(text));
  /** The entries by their headwords, without the phrases and inflections that they contain. */
  const slugs = new Map<string, string>();
  const headwords = new Map<string, Headword[]>();
  for (const { data } of db.query<{ data: string }, []>('SELECT data FROM entries').iterate()) {
    const entry: DictionaryEntry = JSON.parse(data);
    for (const name of [
      entry.key,
      ...entry.homographs.flatMap(({ headword, alternateHeadwords }) => [
        headword.replace(MARKS, ''),
        ...alternateHeadwords.map((alternate) => alternate.replace(MARKS, '')),
      ]),
    ])
      if (slugOf(name) === entry.slug) slugs.set(normalizeLookup(name), entry.slug);
    headwords.set(
      entry.slug,
      entry.homographs.map(({ partOfSpeech, content }, place) => ({
        key: headwordId(entry.slug, place),
        slug: entry.slug,
        word: entry.key,
        speeches: speechesOf(partOfSpeech ?? ''),
        isLater: entry.later ?? false,
        content,
        text: new Set(wordsOf(content)),
      }))
    );
  }
  const judged = readLines<Judged>('judged.jsonl');
  const apart = new Set(
    judged.flatMap(({ key, apart = [] }) => apart.map((word) => `${key} ${word}`))
  );
  const found = new Map<
    string,
    Record<'synonyms' | 'opposites' | 'related', Map<string, Synonym>>
  >();
  function add(
    { key, slug: own }: Headword,
    list: 'synonyms' | 'opposites' | 'related',
    text: string,
    source: SynonymSource,
    about: Pick<Synonym, 'sense' | 'label' | 'subject' | 'meaning' | 'later'> = {}
  ): void {
    const slug = slugOf(text);
    if (slug === own) return;
    let lists = found.get(key);
    if (!lists)
      found.set(key, (lists = { synonyms: new Map(), opposites: new Map(), related: new Map() }));
    const word = text.toLowerCase();
    const id = slugs.get(normalizeLookup(text)) ?? word;
    const known = lists[list].get(id);
    if (known) {
      if (!known.sources.includes(source)) known.sources.push(source);
      known.sense ??= about.sense;
      // A word that one source gives without a label is in use.
      if (source !== 'entry' || !about.label) delete known.label;
      if (!about.later) delete known.later;
      // The entry of the synonym explains only what no other source gives.
      if (source !== 'entry') {
        delete known.subject;
        delete known.meaning;
      }
    } else lists[list].set(id, { word, slug, sources: [source], ...about });
  }
  const sharing = (slug: string | undefined, speeches: ReadonlySet<Speech>) =>
    (headwords.get(slug ?? '') ?? []).filter((other) =>
      Array.from(speeches).some((speech) => other.speeches.has(speech))
    );
  /** The headword that some words are about, where an entry has several of one part of speech. */
  function meant(candidates: ReadonlyArray<Headword>, about: ReadonlyArray<string>): Headword[] {
    if (candidates.length < 2) return [...candidates];
    const own = candidates[0].word.toLowerCase();
    const score = ({ text }: Headword) =>
      about.filter((word) => word.toLowerCase() !== own && text.has(word.toLowerCase())).length +
      text.size / 1000;
    return [candidates.reduce((best, other) => (score(other) > score(best) ? other : best))];
  }

  for (const headword of Array.from(headwords.values()).flat()) {
    const { speeches, word, isLater } = headword;
    const isWord = (text: string) => text.length > 1 && sharing(slugOf(text), speeches).length > 0;
    const [slug, place = '1'] = headword.key.split('/');
    let first: string | undefined;
    for (const { items, source, sense, label, subject } of statements(headword.content, isWord)) {
      first ??= sense;
      const meaning = sense && sense !== first ? [slug, place, sense].join('/') : undefined;
      for (const item of items) {
        const isNegated = word.toLowerCase() === `un${item.text.toLowerCase()}`;
        if (isNegated || apart.has(`${headword.key} ${item.text.toLowerCase()}`)) continue;
        const later = item.isLater || isLater || undefined;
        add(headword, 'synonyms', item.text, source, { sense, label, later });
        const named = sharing(slugs.get(normalizeLookup(item.text)), speeches);
        for (const other of meant(named, [word, ...headword.text]))
          add(other, 'synonyms', word, 'entry', { label, subject, meaning, later });
      }
    }
    for (const opposite of opposites(headword.content)) {
      add(headword, 'opposites', opposite, 'definition');
      const named = sharing(slugs.get(normalizeLookup(opposite)), speeches);
      for (const other of meant(named, [word, ...headword.text]))
        add(other, 'opposites', word, 'entry');
    }
  }

  for (const { word, partOfSpeech, senses = [] } of readLines<Lemma>('soule.jsonl'))
    for (const items of senses.map(lemmaItems))
      for (const headword of meant(sharing(slugOf(word), speechesOf(partOfSpeech ?? '')), items))
        for (const item of items) add(headword, 'synonyms', item, 'soule');
  for (const lemma of readLines<Lemma>('ordway.jsonl')) {
    const synonyms = lemmaItems(lemma.synonyms);
    const candidates = headwords.get(slugOf(lemma.word) ?? '') ?? [];
    // Most of its entries leave out the part of speech, which their synonyms show.
    const shares = candidates.map(
      ({ speeches }) => synonyms.filter((item) => sharing(slugOf(item), speeches).length).length
    );
    const matching = lemma.partOfSpeech
      ? sharing(slugOf(lemma.word), speechesOf(lemma.partOfSpeech))
      : candidates.filter((_, i) => shares[i] === Math.max(...shares));
    for (const headword of meant(matching, synonyms)) {
      for (const item of synonyms) add(headword, 'synonyms', item, 'ordway');
      for (const item of lemmaItems(lemma.opposites)) add(headword, 'opposites', item, 'ordway');
    }
  }

  for (const { key, nearest = [], related = [] } of judged) {
    const [slug, place = '1'] = key.split('/');
    const headword = headwords.get(slug)?.[Number(place) - 1];
    if (!headword) continue;
    if ((found.get(key)?.synonyms.size ?? 0) < FEW)
      for (const word of nearest) add(headword, 'synonyms', word, 'nearest');
    if (!found.get(key)?.synonyms.size)
      for (const word of related) add(headword, 'related', word, 'nearest');
  }

  const weight = ({ sources, label }: Synonym) =>
    sources.reduce((sum, source) => sum + WEIGHTS[source], label ? -0.5 : 0);
  const inOrder = (list: Map<string, Synonym>) =>
    Array.from(list.values()).sort((a, b) => weight(b) - weight(a));
  const thesaurus = new Map<string, Synonyms>();
  for (const [key, lists] of found) {
    for (const [id, { sources }] of lists.synonyms) {
      const opposite = lists.opposites.get(id);
      if (!opposite) continue;
      const isWebster = sources.includes('list') || sources.includes('definition');
      const isOrdway = opposite.sources.every((source) => source === 'ordway');
      lists[isWebster && isOrdway ? 'opposites' : 'synonyms'].delete(id);
    }
    const synonyms = inOrder(lists.synonyms);
    const related = Array.from(lists.related.values());
    const opposites = inOrder(lists.opposites);
    if (synonyms.length || related.length || opposites.length)
      thesaurus.set(key, { synonyms, related, opposites });
  }
  return thesaurus;
}
