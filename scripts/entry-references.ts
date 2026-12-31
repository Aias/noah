import { normalizeLookup } from '../app/lib/lookup';
import type { DictionaryEntry, LexicalBlock } from '../app/lib/types';
import { entryAliases, headwordMarks, unambiguousAliases } from './entry-aliases';
import { slugify } from './slug';

interface ReferenceTarget {
  recorded?: string;
  sense?: string;
  subsense?: string;
  compoundSense?: string;
  subsenseLetter?: string;
  partOfSpeech?: string;
  homographNumber?: number;
  phrases: ReadonlyArray<string>;
}

export interface EntryResolver {
  (slug: string): string | undefined;
  spelled?: (slug: string) => string | undefined;
  qualified?: (text: string, partOfSpeech: string, currentSlug: string) => string | undefined;
  fragment?: (slug: string, target: ReferenceTarget) => string | undefined;
}

interface EntryTargets {
  ids: Set<string>;
  compounds: Map<string, { id: string; homographNumber: number }>;
  homographs: { id?: string; partsOfSpeech: string[]; senses: Map<string, string> }[];
}

function spelling(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/(?<=\p{L})[ -]+(?=\p{L})/gu, '');
}

function headwordNames(text: string): string[] {
  const name = normalizeLookup(text.replace(headwordMarks, ''));
  return [name, name.replace(/(?<=\p{L})-(?=\p{L})/gu, '')];
}

export function phraseName(text: string): string {
  return normalizeLookup(text.replace(headwordMarks, ''))
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim();
}

function collectTargets(
  content: ReadonlyArray<LexicalBlock>,
  targets: EntryTargets,
  homographNumber: number,
  senses?: Map<string, string>
): void {
  for (const block of content) {
    if (block.kind === 'sense' && block.id) {
      targets.ids.add(block.id);
      const number = /^(\d+)\.?$/.exec(block.number)?.[1];
      if (number && senses && !senses.has(number)) senses.set(number, block.id);
      collectTargets(block.content, targets, homographNumber, number ? undefined : senses);
    } else if (block.kind === 'compound' && block.id) {
      targets.ids.add(block.id);
      for (const headword of block.headwords) {
        if (!targets.compounds.has(phraseName(headword)))
          targets.compounds.set(phraseName(headword), { id: block.id, homographNumber });
      }
      collectTargets(block.content, targets, homographNumber);
    } else if ('content' in block) collectTargets(block.content, targets, homographNumber);
  }
}

export function decodeEntryKey(key: string): string {
  return key
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .normalize('NFC');
}

export function createEntryReferences(
  source: ReadonlyMap<string, string>,
  parse: (key: string, html: string) => DictionaryEntry
) {
  const canonical = new Map<string, string>();
  const aliasesByEntry = new Map<string, ReadonlyArray<string>>();
  const pointersByEntry = new Map<string, ReadonlyArray<string>>();
  const headwordsByEntry = new Map<string, ReadonlyArray<string>>();
  const definedByEntry = new Map<string, ReadonlyArray<string>>();
  for (const [rawKey, html] of source) {
    const key = decodeEntryKey(rawKey);
    canonical.set(slugify(key), key);
    const { names, deferred, defined, headwords } = entryAliases(key, html);
    aliasesByEntry.set(key, names);
    headwordsByEntry.set(key, headwords);
    definedByEntry.set(key, defined);
    if (deferred.length) pointersByEntry.set(key, deferred);
  }
  /** The names that lead to one entry alone among some of the entries. */
  const aliasesAmong = (keys: ReadonlySet<string>) => {
    const [names, pointers, ...preferred] = [
      aliasesByEntry,
      pointersByEntry,
      headwordsByEntry,
      definedByEntry,
    ].map((byEntry) => new Map(Array.from(byEntry).filter(([key]) => keys.has(key))));
    return unambiguousAliases(names, pointers, preferred);
  };
  const aliases = aliasesAmong(new Set(aliasesByEntry.keys()));
  const resolve: EntryResolver = (slug) => {
    const name = normalizeLookup(slug.replaceAll('_', ' '));
    const folded = name
      .normalize('NFD')
      .replace(/\u0308/g, '')
      .normalize('NFC');
    return canonical.get(slug) ?? aliases.get(name) ?? aliases.get(folded);
  };
  const spellings = new Map<string, string | null>();
  for (const [name, key] of aliases) {
    const spelled = spelling(name.replace(/^-+|-+$/g, ''));
    const previous = spellings.get(spelled);
    spellings.set(spelled, previous === undefined || previous === key ? key : null);
  }
  resolve.spelled = (slug) => {
    const name = normalizeLookup(slug.replaceAll('_', ' ')).replace(/(?<=\p{L}\p{L})-+$/u, '');
    const key = spellings.get(spelling(name));
    return key ? slugify(key) : undefined;
  };
  const qualified = new Map<string, Set<string>>();
  const targetsByEntry = new Map<string, EntryTargets>();
  /** The entries without references, which parse the same with the resolver as without it. */
  const unlinked = new Map<string, DictionaryEntry>();
  for (const [rawKey, html] of source) {
    const key = decodeEntryKey(rawKey);
    const targets: EntryTargets = { ids: new Set(), compounds: new Map(), homographs: [] };
    targetsByEntry.set(key, targets);
    const entry = parse(key, html);
    if (!/\ber\b/.test(html)) unlinked.set(rawKey, entry);
    for (const homograph of entry.homographs) {
      const senses = new Map<string, string>();
      if (homograph.id) targets.ids.add(homograph.id);
      collectTargets(homograph.content, targets, targets.homographs.length + 1, senses);
      targets.homographs.push({
        id: homograph.id,
        partsOfSpeech: homograph.header.flatMap((part) =>
          part.kind === 'partOfSpeech' ? [normalizeLookup(part.text)] : []
        ),
        senses,
      });
      let names: string[] = [];
      let labeled = false;
      for (const part of homograph.header) {
        if (part.kind === 'headword') {
          if (labeled) names = [];
          names.push(...headwordNames(part.text));
          labeled = false;
        } else if (part.kind === 'partOfSpeech') {
          const label = normalizeLookup(part.text);
          for (const name of names) {
            const owners = qualified.get(`${name}\u0000${label}`) ?? new Set<string>();
            owners.add(key);
            qualified.set(`${name}\u0000${label}`, owners);
          }
          labeled = true;
        }
      }
    }
  }
  resolve.qualified = (text, partOfSpeech, currentSlug) => {
    const lexical = text.trim().replace(/,\s*\d+\.?\s*$/, '');
    const name = headwordNames(currentSlug.endsWith('.') ? lexical : lexical.replace(/\.$/, ''))[0];
    const owners = qualified.get(`${name}\u0000${normalizeLookup(partOfSpeech)}`);
    if (!owners || owners.has(resolve(currentSlug) ?? '') || owners.size !== 1) return;
    const owner = owners.values().next().value;
    return owner ? slugify(owner) : undefined;
  };
  resolve.fragment = (
    slug,
    {
      recorded,
      sense,
      subsense,
      compoundSense,
      subsenseLetter,
      partOfSpeech,
      homographNumber,
      phrases,
    }
  ) => {
    const key = resolve(slug) ?? '';
    const targets = targetsByEntry.get(key);
    if (!targets) return;
    if (recorded && targets.ids.has(recorded)) return recorded;
    const label = partOfSpeech && ` ${normalizeLookup(partOfSpeech)} `;
    const labeled = label
      ? targets.homographs.filter(({ partsOfSpeech }) =>
          partsOfSpeech.some((part) => ` ${part} `.includes(label))
        )
      : [];
    const numbered = homographNumber ? targets.homographs[homographNumber - 1] : undefined;
    const ordinal =
      numbered && (!label || numbered.partsOfSpeech.some((part) => ` ${part} `.includes(label)))
        ? numbered
        : undefined;
    const id = sense
      ? (ordinal ? [ordinal] : [...labeled, ...targets.homographs])
          .map(({ senses }) => senses.get(sense))
          .find(Boolean)
      : undefined;
    if (id) return subsense && targets.ids.has(`${id}-${subsense}`) ? `${id}-${subsense}` : id;
    const lettered = subsenseLetter
      ? [...targets.ids].filter((candidate) =>
          new RegExp(`^(?:\\d+-)*${subsenseLetter}$`).test(candidate)
        )
      : [];
    if (lettered.length === 1) return lettered[0];
    const name = phraseName(key);
    for (const phrase of phrases) {
      const compound = phraseName(phrase) !== name && targets.compounds.get(phraseName(phrase));
      if (compound && (!homographNumber || compound.homographNumber === homographNumber))
        return compoundSense && targets.ids.has(`${compound.id}-${compoundSense}`)
          ? `${compound.id}-${compoundSense}`
          : compound.id;
    }
    return (ordinal ?? labeled[0])?.id;
  };
  return { aliases, aliasesAmong, resolve, unlinked };
}

export function entryReferenceSlug(
  text: string,
  resolve?: EntryResolver,
  partOfSpeech?: string
): string | undefined {
  const slug = slugify(normalizeLookup(text.replace(/,\s*\d+\.?\s*$/, '')));
  const undotted = slug.replace(/\.$/, '');
  const current =
    slug.endsWith('.') && resolve && !resolve(slug) && resolve(undotted) ? undotted : slug;
  const target = (partOfSpeech && resolve?.qualified?.(text, partOfSpeech, current)) || current;
  if (!resolve || resolve(target)) return target;
  const singular = target.replace(/s$/, '');
  return resolve.spelled?.(target) ?? (resolve(singular) ? singular : resolve.spelled?.(singular));
}
