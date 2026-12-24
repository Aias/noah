import { expect, test } from 'bun:test';
import { load } from 'cheerio';
import { readDictionarySource } from './dictionary-source';

const words = (text: string) => text.replace(/[\s()]+/g, ' ').trim();
const letters = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const repeated = (texts: ReadonlyArray<string>) =>
  texts.filter((text, index) => texts.indexOf(text) < index);

test('no entry repeats a homograph, a quotation within one, or the pronunciation of a heading', () => {
  const repeats = [...readDictionarySource()].flatMap(([key, html]) => {
    const $ = load(html, null, false);
    const pronunciations = $('.pr')
      .toArray()
      .filter((pr) => {
        const first = words($(pr).text());
        return $(pr)
          .add($(pr).parent('.mhw'))
          .nextUntil(':not(i, .pr)')
          .filter('.pr')
          .toArray()
          .some((next) => {
            const second = words($(next).text());
            return /\p{L}/u.test(second) && first.includes(second);
          });
      })
      .map((pr) => `${key}: ${words($(pr).text())}`);
    const homographs = html.split(/(?=<h2 )/).map((homograph) => load(homograph, null, false));
    const quotations = homographs.flatMap((homograph) => {
      homograph('.qau').remove();
      return repeated(
        homograph('.q')
          .toArray()
          .map((q) => letters(homograph(q).text()))
      );
    });
    const entries = repeated(
      homographs
        .filter((homograph) => homograph('.def').length)
        .map((homograph) => words(homograph.text()))
    );
    return [...pronunciations, ...[...entries, ...quotations].map((text) => `${key}: ${text}`)];
  });
  expect(repeats).toEqual([]);
}, 60_000);
