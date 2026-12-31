import type { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { headwordId } from '../app/(dictionary)/format';
import { normalizeLookup } from '../app/lib/lookup';
import type {
  DictionaryEntry,
  LexicalBlock,
  Synonym,
  Synonyms,
  SynonymSource,
} from '../app/lib/types';
import { LEAD, opposites, statements, wordsOf } from './entry-synonyms';

const SOURCES = join(import.meta.dir, '..', 'src');
/** Synonyms of a headword that the books leave without this many are filled with the nearest in meaning. */
const FEW = 3;
/** The accents of a headword as it is printed, and the sign of a foreign word. */
const MARKS = /[′ˊ″‖]/g;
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

/**
 * The synonyms of each headword that has any, by the id of the headword. Those of the printed text
 * are without the words that a model chose.
 */
export function buildThesaurus(db: Database, isPrinted = false): Map<string, Synonyms> {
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
    const meantBy = (text: string) =>
      meant(sharing(slugs.get(normalizeLookup(text)), speeches), [word, ...headword.text]);
    let first: string | undefined;
    for (const { items, source, sense, label, subject } of statements(headword.content, isWord)) {
      first ??= sense;
      const meaning = sense && sense !== first ? [slug, place, sense].join('/') : undefined;
      for (const item of items) {
        const isNegated = word.toLowerCase() === `un${item.text.toLowerCase()}`;
        if (isNegated || apart.has(`${headword.key} ${item.text.toLowerCase()}`)) continue;
        const later = item.isLater || isLater || undefined;
        add(headword, 'synonyms', item.text, source, { sense, label, later });
        for (const other of meantBy(item.text))
          add(other, 'synonyms', word, 'entry', { label, subject, meaning, later });
      }
    }
    for (const opposite of opposites(headword.content)) {
      add(headword, 'opposites', opposite, 'definition');
      for (const other of meantBy(opposite)) add(other, 'opposites', word, 'entry');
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

  for (const { key, nearest = [], related = [] } of isPrinted ? [] : judged) {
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
