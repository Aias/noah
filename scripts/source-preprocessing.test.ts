import { expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { parseEntry, preprocess } from './build-db';

test.each(['', '()', '( )'])('omits an empty tagged pronunciation: %s', (field) => {
  const raw = `<h2 class="hw">Example</h2><div class="pr">${field}</div>, <div class="pos">noun</div><div class="plu">pl. <div class="plw">Examples</div><div class="pr">${field}</div></div><div class="def">Literal () remains.</div>`;
  const entry = parseEntry('Example', raw);
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr')).toHaveLength(0);
  expect($.text()).toContain('Example, noun');
  expect($.text()).toContain('pl. ExamplesLiteral () remains.');
  expect(entry.homographs[0].pronunciation).toBeNull();
  expect(entry.homographs[0].header).toEqual([
    { kind: 'headword', text: 'Example' },
    { kind: 'partOfSpeech', text: 'noun' },
  ]);
});

test('keeps the whole respelling of an abbreviated pronunciation', () => {
  const raw = `<h2 class="hw">Ac-cloy′</h2><div class="pr" data-full="(a&amp;#x306;k-kloi&amp;#x2032;)">(-kloi&#x2032;)</div>, <div class="pos">v. t.</div><div class="def">To fill.</div>`;
  const $ = cheerio.load(preprocess(raw));
  expect($('.pr').attr('data-full')).toBe('(a&#x306;k-kloi&#x2032;)');
  expect($('.pr').text()).toBe('(-kloi\u2032)');
  const homograph = parseEntry('Accloy', raw).homographs[0];
  expect(homograph.pronunciation).toBe('-kloi\u2032');
  expect(homograph.header.find((part) => part.kind === 'pronunciation')).toEqual({
    kind: 'pronunciation',
    html: '(-kloi\u2032)',
    full: '(a\u0306k-kloi\u2032)',
  });
});
