import { expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseEntry } from '../../scripts/build-db';
import { readDictionarySource } from '../../scripts/dictionary-source';
import { EntryView, QuotationView } from './entry';

const source = readDictionarySource();

function rendered(key: string) {
  const raw = source.get(key);
  if (raw === undefined) throw new Error(`Missing entry: ${key}`);
  return cheerio.load(
    renderToStaticMarkup(createElement(EntryView, { entry: parseEntry(key, raw) }))
  );
}

test.each([
  ['Aback', 'To be taken aback.'],
  ['Abaft', 'Abaft the beam.'],
  ['Abacus', 'Abacus harmonicus (Mus.),'],
  ['Converging', 'Converging rays (Opt.),'],
  ['Coursey', '(Naut.) A space'],
  ['Crab', '(Naut.) To drift'],
])('%s preserves inline word and punctuation boundaries', (key, phrase) => {
  expect(rendered(key)('article').text().replace(/\s+/g, ' ')).toContain(phrase);
});

test('a credit marks its later words inside the author link', () => {
  const $ = cheerio.load(
    renderToStaticMarkup(
      createElement(QuotationView, {
        entryKey: 'Obscene',
        quotation: {
          kind: 'quotation',
          html: 'A girdle foul with grease.',
          authors: ['Dryden (Aeneid, vi. 417).'],
          authorsHtml: { 0: 'Dryden<span class="later"> (Aeneid, vi. 417)</span>.' },
        },
      })
    )
  );
  const credit = $('.quotation-author a[href="/authors/john_dryden"]');
  expect(credit.text()).toBe('Dryden (Aeneid, vi. 417).');
  expect(credit.find('.later').text()).toBe(' (Aeneid, vi. 417)');
});

test('a heading marks its later comma and the later word of its label', () => {
  const $ = cheerio.load(
    renderToStaticMarkup(
      createElement(EntryView, {
        entry: {
          key: 'Brazilian',
          slug: 'brazilian',
          homographs: [
            {
              headword: 'Bra-zil′ian',
              alternateHeadwords: [],
              pronunciation: null,
              partOfSpeech: 'proper adjective',
              header: [
                { kind: 'headword', text: 'Bra-zil′ian' },
                { kind: 'text', text: ',', html: '<span class="later">,</span>' },
                {
                  kind: 'partOfSpeech',
                  text: 'proper adjective',
                  html: '<span class="later">proper </span>adjective',
                },
              ],
              content: [],
            },
          ],
        },
      })
    )
  );
  expect($('header').text()).toBe('Bra-zil′ian, proper adjective');
  expect($('header .later').text()).toBe(',proper ');
});

test('A per se keeps its etymology on the compound line', () => {
  const $ = rendered('A');
  const heading = $('strong')
    .filter((_, node) => $(node).text().trim() === 'A per se')
    .first();
  const compound = heading.closest('div');
  expect(compound.text().replace(/\s+/g, ' ')).toContain('A per se (L. per se by itself), one');
  expect(compound.children('div')).toHaveLength(0);
});

test('Abacus forms begin with the language qualifier', () => {
  const $ = rendered('Abacus');
  const forms = $('article section').first().children('div').first();
  expect(forms.text()).toMatch(/^E\. /);
});

test('Abandon renders its comparison without an isolated source separator', () => {
  const $ = rendered('Abandon');
  expect($('article span').filter((_, node) => $(node).text().trim() === '–')).toHaveLength(0);
  expect($('div.border-l-2').first().text()).toMatch(/^To Abandon/);
});

test.each([
  ['Ablen', 'Ab′let (a\u0306b′le\u0306t), Ab′len'],
  ['Ablins', 'Ai′blins, A′blins'],
])('%s preserves punctuation between alternate headwords', (key, phrase) => {
  expect(rendered(key)('article header').text()).toContain(phrase);
});
