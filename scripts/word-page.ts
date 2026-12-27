import { headwordId } from '../app/(dictionary)/format';
import { synonymsHtml } from '../app/(dictionary)/synonyms';
import { shorten } from '../app/lib/shorten';
import type { DictionaryEntry, Synonyms, WordPage } from '../app/lib/types';
import { renderEntry } from './entry-html';

const ADDRESS = '/entry/';
/** About as much as a search result shows. */
const LONGEST_DEFINITION = 200;

export function wordPage(
  entry: DictionaryEntry,
  thesaurus: ReadonlyMap<string, Synonyms>,
  findSlug: (slug: string) => string | undefined
): Omit<WordPage, 'previous' | 'next'> {
  const $ = renderEntry(entry, (name, section) => {
    const slug = findSlug(name);
    return slug ? ADDRESS + encodeURIComponent(slug) + (section ? `#${section}` : '') : null;
  });
  const first = $('.homograph').first();
  const definitions = first.find('.definition');
  const text = (definitions.length ? definitions : first.children(':not(.header)'))
    .map((_, element) => $(element).text())
    .get()
    .join(' ');
  $('img').addClass('dark:opacity-85 dark:invert');
  $('h2.headword').first().prop('tagName', 'h1');
  $('.homograph').each((place, homograph) => {
    const synonyms = thesaurus.get(headwordId(entry.slug, place));
    if (synonyms)
      $(homograph).append(`<div class="thesaurus">${synonymsHtml(synonyms, ADDRESS)}</div>`);
  });
  return {
    html: $.html(),
    headword: entry.homographs[0].headword,
    pronunciation: first.find('.header .pronunciation').first().html() ?? '',
    definition: shorten(text.replace(/\s+/g, ' ').trim(), LONGEST_DEFINITION),
    picture: first.find('figure img').attr('src'),
  };
}
