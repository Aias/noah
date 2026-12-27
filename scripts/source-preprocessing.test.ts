import { expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { parseEntry, preprocess } from './build-db';

test('keeps the whole respelling of an abbreviated pronunciation', () => {
  const raw = `<h2 class="hw">Ac-cloy′</h2><div class="pr" data-full="(a&amp;#x306;k-kloi&amp;#x2032;)">(-kloi&#x2032;)</div>, <div class="pos">v. t.</div><div class="def">To fill.</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr').html()).toBe(
    '<span class="pr-abbreviated">(-kloi\u2032)<span class="pr-full">(a\u0306k-kloi\u2032)</span></span>'
  );
  expect(parseEntry('Accloy', raw).homographs[0].pronunciation).toBe('-kloi\u2032');
});

test('places the double diacritic of a whole respelling between the two vowels', () => {
  const raw = `<h2 class="hw">Bar′wood</h2><div class="pr" data-full="(ba&amp;#x308;r&amp;#x2032;woo&amp;#x35D;d)">(-woo&#x35D;d)</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr-full').text()).toBe('(ba\u0308r\u2032wo\u035dod)');
});

test('links the numbers of the roots in an etymology, and no square root', () => {
  const raw = `<h2 class="hw">Yawn</h2><div class="ety">[OE. <div class="ets">yanen</div>. &#x221A;47 <div class="ets">b</div>. Cf. &#x221A;88, 251.]</div> <div class="def">As &#x221A;2.</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect(
    $('a')
      .toArray()
      .map((link) => [$(link).text(), $(link).attr('href')])
  ).toEqual([
    ['√47', '#/roots/47b'],
    ['√88', '#/roots/88'],
    ['251', '#/roots/251'],
  ]);
});
