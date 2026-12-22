import { expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { parseEntry, preprocess } from './build-db';

test('keeps the whole respelling of an abbreviated pronunciation', () => {
  const raw = `<h2 class="hw">Ac-cloy′</h2><div class="pr" data-full="(a&amp;#x306;k-kloi&amp;#x2032;)">(-kloi&#x2032;)</div>, <div class="pos">v. t.</div><div class="def">To fill.</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr').html()).toBe(
    '<span class="pr-abbreviated" tabindex="0">(-kloi\u2032)<span class="pr-full">(a\u0306k-kloi\u2032)</span></span>'
  );
  expect(parseEntry('Accloy', raw).homographs[0].pronunciation).toBe('-kloi\u2032');
});

test('places the double diacritic of a whole respelling between the two vowels', () => {
  const raw = `<h2 class="hw">Bar′wood</h2><div class="pr" data-full="(ba&amp;#x308;r&amp;#x2032;woo&amp;#x35D;d)">(-woo&#x35D;d)</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr-full').text()).toBe('(ba\u0308r\u2032wo\u035dod)');
});
