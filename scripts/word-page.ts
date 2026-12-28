import { headwordId, hrefOf, pictureMasks } from '../app/(dictionary)/format';
import { synonymsHtml } from '../app/(dictionary)/synonyms';
import { shorten } from '../app/lib/shorten';
import type { DictionaryEntry, Synonyms, WordPage } from '../app/lib/types';
import { renderEntry } from './entry-html';
import { scaleNotes } from './scale-notes';

/** The address of the dictionary. */
const DICTIONARY = '/';
/** About as much as a search result shows. */
const LONGEST_DEFINITION = 200;

/** The page of a word, and the short definition of each of its headwords. */
export function wordPage(
  entry: DictionaryEntry,
  thesaurus: ReadonlyMap<string, Synonyms>,
  findSlug: (slug: string) => string | undefined
): { page: Omit<WordPage, 'previous' | 'next'>; definitions: string[] } {
  const $ = renderEntry(entry, (name) => {
    const slug = findSlug(name);
    return slug ? DICTIONARY + hrefOf(slug) : null;
  });
  const first = $('.homograph').first();
  const definitions = Array.from($('.homograph'), (homograph) => {
    const defined = $(homograph).find('.definition').not('.compound .definition');
    const text = (defined.length ? defined : $(homograph).children(':not(.header)'))
      .map((_, element) => $(element).text())
      .get()
      .join(' ');
    return shorten(text.replace(/\s+/g, ' ').trim(), LONGEST_DEFINITION);
  });
  $('a[href^="#/"]').attr('href', (_, href) => `/${href}`);
  $('img')
    .addClass('engraving')
    .attr('style', (index) => {
      const file = $('img').eq(index).attr('src') ?? '';
      return pictureMasks(file, scaleNotes(file));
    });
  $('h2.headword').first().prop('tagName', 'h1');
  $('.homograph').each((place, homograph) => {
    const synonyms = thesaurus.get(headwordId(entry.slug, place));
    if (synonyms)
      $(homograph).append(`<div class="thesaurus">${synonymsHtml(synonyms, DICTIONARY)}</div>`);
  });
  const page = {
    html: $.html(),
    headword: entry.homographs[0].headword,
    pronunciation: first.find('.header .pronunciation').first().html() ?? '',
    definition: definitions[0],
    picture: first.find('figure img').attr('src'),
  };
  return { page, definitions };
}
