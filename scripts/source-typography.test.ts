import { describe, expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { readDictionarySource } from './dictionary-source';
import { normalizeSourceTypography } from './source-typography.ts';

const source = readDictionarySource();

function sourceDocument(key: string): cheerio.CheerioAPI {
  const html = source.get(key);
  if (html === undefined) throw new Error(`Missing dictionary entry: ${key}`);
  const $ = cheerio.load(
    html,
    { xml: { xmlMode: false, recognizeSelfClosing: true, encodeEntities: 'utf8' } },
    false
  );
  $('div').each((_, element) => {
    element.tagName = 'span';
  });
  normalizeSourceTypography($);
  return cheerio.load($.html());
}

describe('source typography', () => {
  test('separates a pronunciation alternative without changing phonetic fragments', () => {
    const $ = cheerio.load(
      '<span class="pr">(ăm-brō′zhȧ<em class="it">or</em>ăm-brō′zhĭ-ȧ)</span><span class="pr">(k<em class="it">a</em>l)</span><span class="ety">x<em>or</em>y</span>'
    );
    normalizeSourceTypography($);
    normalizeSourceTypography($);
    expect($('.pr').first().text()).toBe('(ăm-brō′zhȧ or ăm-brō′zhĭ-ȧ)');
    expect($('.pr').last().html()).toBe('(k<em class="it">a</em>l)');
    expect($('.ety').text()).toBe('xory');
  });

  test('subscripts chemical formula digits without changing text or existing superscripts', () => {
    const $ = cheerio.load(
      '<span class="chform">C6H5.NH.CO.CH3</span><span class="chform">NO3<sup>-</sup></span><span class="chform">H<sub>2</sub>O</span><span>Chapter 12</span>'
    );
    const before = $.text();
    normalizeSourceTypography($);
    normalizeSourceTypography($);
    expect($.text()).toBe(before);
    expect($('.chform').eq(0).html()).toBe('C<sub>6</sub>H<sub>5</sub>.NH.CO.CH<sub>3</sub>');
    expect($('.chform').eq(1).html()).toBe('NO<sub>3</sub><sup>-</sup>');
    expect($('.chform').eq(2).html()).toBe('H<sub>2</sub>O');
    expect($('sub sub')).toHaveLength(0);
    expect($('span').last().html()).toBe('Chapter 12');
  });

  test.each([
    ['Aard-wolf', 'wo͝olf'],
    ['Abb wool', 'wo͝ol'],
    ['Ado', 'do͞o′'],
  ])('%s places its double diacritic between the two vowels', (key, pronunciation) => {
    expect(sourceDocument(key)('.pr').first().text()).toContain(pronunciation);
  });

  test('writes Greek final sigma and iota subscripts without changing other text', () => {
    const $ = cheerio.load(
      '<span class="grk">ζῦθοσ ξιφοειδήσ σ ἀσ- ζῶ,ον ὠ,όν</span><span class="grk">α,</span><span class="ets">os, as</span>'
    );
    normalizeSourceTypography($);
    normalizeSourceTypography($);
    expect($('.grk').first().text()).toBe('ζῦθος ξιφοειδής σ ἀσ- ζῷον ᾠόν');
    expect($('.grk').last().text()).toBe('ᾳ');
    expect($('.ets').text()).toBe('os, as');
  });

  test.each([
    ['Zythum', 'ζῦθος'],
    ['Egg', 'ᾠόν'],
  ])('%s writes its Greek etymon as printed', (key, greek) => {
    expect(sourceDocument(key)('.grk').text().normalize('NFC')).toContain(greek.normalize('NFC'));
  });

  test('leaves correctly encoded double and single diacritics unchanged', () => {
    const text = 'o͝o o͞o ō ŏ';
    const $ = cheerio.load(`<span class="pr">${text}</span>`);
    normalizeSourceTypography($);
    normalizeSourceTypography($);
    expect($('.pr').text()).toBe(text);
  });

  test('sets the tables of the calendars and of the legislatures whole', () => {
    const cells = (key: string) => {
      const $ = sourceDocument(key);
      return $('table')
        .toArray()
        .map((table) =>
          $(table)
            .find('tbody tr')
            .toArray()
            .map((row) =>
              $(row)
                .children()
                .toArray()
                .map((cell) => $(cell).text())
            )
        );
    };
    const [perpetual] = cells('Perpetual calendar');
    expect(perpetual).toHaveLength(7 + 31);
    expect(new Set(perpetual.map((row) => row.length))).toEqual(new Set([13]));
    expect(new Set(perpetual.slice(7).flat().filter(Boolean).map(Number))).toEqual(
      new Set(Array.from({ length: 212 }, (_, index) => 1750 + index))
    );
    const [legislatures] = cells('Legislature');
    expect(legislatures).toHaveLength(22);
    expect(legislatures.filter((row) => row.some((cell) => !cell)).map(([state]) => state)).toEqual(
      ['Greece']
    );
    expect(cells('Hindu calendar')[0][0]).toEqual([
      'Baisakh',
      'April-May',
      'Katik (Kartik)',
      'Oct.-Nov.',
    ]);
    expect(cells('Jewish calendar')[1][7].slice(0, 5)).toEqual([
      '5668 d. l.',
      '',
      'Sept.',
      '9,',
      '1907',
    ]);
  });

  test('does not interpret transliteration markers as table rows', () => {
    const $ = sourceDocument('Kami');
    expect($('.tr').length).toBeGreaterThan(0);
    expect($('tr')).toHaveLength(0);
  });

  test('renders marked powers and charges as superscripts', () => {
    const $ = sourceDocument('Ion');
    expect($('sup.exp').text().trim()).toBe('-10');
    expect(
      $('sup.sups')
        .map((_, element) => $(element).text())
        .get()
    ).toContain('+++');
    expect($('.sn').last().text().trim()).toBe('2.');
  });

  test('renders explicitly marked subscripts', () => {
    const $ = sourceDocument('Subscript');
    expect($('sub.subs').length).toBeGreaterThan(0);
  });
});
