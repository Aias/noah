import { expect, test } from 'bun:test';
import { load } from 'cheerio';
import { readDictionarySource } from './dictionary-source';

const words = (text: string) => text.replace(/[\s()]+/g, ' ').trim();

test('no heading has the same pronunciation twice, and no homograph has the same quotation twice', () => {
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
    const quotations = html.split('<h2 ').flatMap((homograph) => {
      const texts = load(
        homograph,
        null,
        false
      )('.q')
        .toArray()
        .map((q) => words($(q).text()));
      return texts
        .filter((text, index) => texts.indexOf(text) < index)
        .map((text) => `${key}: ${text}`);
    });
    return [...pronunciations, ...quotations];
  });
  expect(repeats).toEqual([]);
}, 60_000);
