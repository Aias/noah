import type { Synonym, Synonyms } from '~/lib/types';
import { hrefOf, TIE } from './format';
import { escapeHtml } from './text';

/** Synonyms that stand together: those of one sense, with one label, or from one source. */
interface Group {
  name: string;
  kind: 'sense' | 'label' | 'source' | 'opposites';
  words: Synonym[];
}

const KINDS = ['sense', 'label', 'source'];

function groupOf({ sources, sense = '', label, subject }: Synonym): Omit<Group, 'words'> {
  const name = label ?? subject;
  if (sources.some((source) => ['list', 'definition', 'entry'].includes(source)))
    return name ? { name, kind: 'label' } : { name: sense.replace(/\d$/, '$&.'), kind: 'sense' };
  if (sources.includes('soule')) return { name: 'Soule', kind: 'source' };
  if (sources.includes('ordway')) return { name: 'Ordway', kind: 'source' };
  return { name: 'Nearest', kind: 'source' };
}

/** The words of an entry in the order of its senses, then those of the other sources. */
export function groupSynonyms({ synonyms, related, opposites }: Synonyms): Group[] {
  const groups = new Map<string, Group>();
  for (const synonym of synonyms) {
    const { name, kind } = groupOf(synonym);
    const group = groups.get(name) ?? { name, kind, words: [] };
    group.words.push(synonym);
    groups.set(name, group);
  }
  return [
    ...Array.from(groups.values()).sort(
      (a, b) =>
        KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) ||
        (a.kind === 'sense' ? a.name.localeCompare(b.name, 'en', { numeric: true }) : 0)
    ),
    { name: 'Cf.', kind: 'source', words: related } satisfies Group,
    { name: 'Ant.', kind: 'opposites', words: opposites } satisfies Group,
  ].filter(({ words }) => words.length);
}

/**
 * Links to the words, each with the number of the meaning that it opens at. Corners surround those
 * that were added after 1913.
 */
export function wordsHtml(words: ReadonlyArray<Synonym>, page = ''): string {
  return words
    .map(({ word, slug, meaning, later }, i) => {
      const text = escapeHtml(word);
      const link = slug ? `<a href="${page}${hrefOf(meaning ?? slug)}">${text}</a>` : text;
      const number = meaning ? `,${TIE}${meaning.split('/')[2]}` : '';
      const start =
        later && !words[i - 1]?.later ? '<span class="later"><i class="added"></i>' : '';
      const end = later && !words[i + 1]?.later ? '<i class="added-end"></i></span>' : '';
      return start + link + number + end;
    })
    .join('; ');
}

/** Each word links to its place in the dictionary, which is at `page`. */
export function synonymsHtml(synonyms: Synonyms, page?: string): string {
  return groupSynonyms(synonyms)
    .map(({ name, kind, words }, i) => {
      const start = !i && (kind === 'sense' || kind === 'label') ? '<abbr>Syn.</abbr>' : '';
      return `<p data-kind="${kind}">${start}${name && `<b>${name}</b>`}${wordsHtml(words, page)}</p>`;
    })
    .join('');
}
