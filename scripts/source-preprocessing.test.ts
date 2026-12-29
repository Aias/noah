import { describe, expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { parseEntry } from './parse-entry';
import { preprocess } from './source-preprocessing';
import { content, entrySource, plain, text } from './test-fixtures';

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

describe('preprocess', () => {
  test('normalizes presentation and references while removing executable content', () => {
    const result = preprocess(
      '<h2 d:priority="2" class="hw">Test</h2><div class="def" onclick="alert(1)" style="color:red"><b>bold</b> and <i>italic</i></div><script>alert(1)</script><div class="er" href="javascript:alert(1)">Test Ref</div>'
    );
    expect(result).not.toMatch(/d:priority|onclick|style=|<script|javascript:/);
    expect(result).toContain('<strong>bold</strong>');
    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('href="/entry/test_ref"');
  });

  test('keeps printed tables whole with their header scopes', () => {
    const paper = cheerio.load(preprocess(entrySource('Paper')));
    const packet = paper('tbody th[scope="row"]').filter(
      (_, cell) => paper(cell).text() === 'Post, Packet'
    );
    expect(paper('tbody th[scope="row"]')).toHaveLength(42);
    expect(packet.siblings('td').eq(1).text()).toBe('18½ × 11½');
    const periodic = cheerio.load(preprocess(entrySource('Periodical')));
    expect(periodic('caption').text()).toStartWith('TABLE OF THE PERIODIC LAW');
    expect(periodic('thead th[scope="col"]').eq(6).text()).toBe('VI.RH2RO3');
    expect(periodic('tbody th[scope="row"]')).toHaveLength(12);
    const law = parseEntry('Periodical', entrySource('Periodical')).homographs[0].content.find(
      (block) => block.kind === 'compound' && block.headwords[0] === 'Periodic law'
    );
    expect(law && text(law.content)).toContain('unknown elements. TABLE OF THE PERIODIC LAW');
  });

  test('sets the printed tables of Element, Law, Logarithm and Solar in table markup', () => {
    const element = cheerio.load(preprocess(entrySource('Element')));
    expect(element('caption').text()).toBe('THE ELEMENTS.[From the 1907 printing.]');
    expect(element('tbody th[scope="row"]')).toHaveLength(79);
    const law = cheerio.load(preprocess(entrySource('Law')));
    expect(law('thead th[scope="col"]')).toHaveLength(9);
    expect(law('tbody tr').last().children().first().text()).toBe('3.9');
    expect(
      cheerio
        .load(preprocess(entrySource('Logarithm')))('td')
        .eq(8)
        .text()
    ).toBe('1,000');
    const solar = cheerio.load(preprocess(entrySource('Solar')));
    expect(solar('caption')).toHaveLength(2);
    expect(solar('tbody th[scope="row"]')).toHaveLength(23);
  });

  test('omits source sense annotations from display text and reference slugs', () => {
    const result = preprocess('<div class="er">Whitecap{2}</div> tissue{1}');
    expect(result).toContain('href="/entry/whitecap"');
    expect(plain(result)).toBe('Whitecap tissue');
  });

  test('keeps Greek etymons distinct from entry references', () => {
    const $ = cheerio.load(
      preprocess(
        '<div class="ety">Gr. <div class="er">λόγος </div>word. See <div class="er">Logic</div>.</div><div class="def">See <div class="er">λόγος</div>.</div>'
      )
    );
    expect($('.ety .grk').text()).toBe('λόγος');
    expect($('.ety .grk').is('a')).toBe(false);
    expect($('.ety a').attr('href')).toBe('/entry/logic');
    expect($('.def a').text()).toBe('λόγος');
    expect($('.def a').attr('href')).toBe('/entry/λόγος');
  });

  test.each([
    ['Ampulla, 2.', 'ampulla'],
    ['Apple, 2.', 'apple'],
    ['Appointee, 2', 'appointee'],
    ['Common, noun', 'common_noun'],
    ['A 1', 'a_1'],
    ['Doe, John', 'doe_john'],
  ])('preserves %s while resolving its lexical target', (label, slug) => {
    const result = preprocess(`<div class="er">${label}</div>`);
    expect(result).toContain(`href="/entry/${slug}"`);
    expect(plain(result)).toBe(label);
  });

  test('preserves local dictionary illustrations and descriptions without allowing remote image sources', () => {
    const result = preprocess(
      '<img src="/illustrations/example.png" alt="Coordinate diagram" width="156" height="129" onerror="alert(1)"/><img src="https://example.com/image.png"/><img src="/illustrations/../private.png"/>'
    );
    expect(result).toContain('src="/illustrations/example.png"');
    expect(result).toContain('alt="Coordinate diagram"');
    expect(result).toContain('width="156" height="129"');
    expect(result).not.toMatch(/onerror|https:|\.\./);
  });

  test('retains typographic quotation marks', () => {
    expect(plain(preprocess('“word” ‘word’'))).toBe('“word” ‘word’');
  });

  test.each(['note', 'usage', 'def'])(
    'retains native quotations inside %s without splitting the surrounding content',
    (kind) => {
      const blocks = content(
        `<div class="${kind}">Before.<div class="q">First line.<br/>Second line.<div class="qau">Author.</div></div>After.</div>`
      );
      expect(blocks).toHaveLength(1);
      const block = blocks[0];
      if (!('html' in block)) throw new Error('Expected retained HTML');
      const $ = cheerio.load(block.html);
      expect($('blockquote.q')).toHaveLength(1);
      expect($('blockquote.q > .qau').text()).toBe('Author.');
      expect($('blockquote.q br')).toHaveLength(1);
      expect(plain(block.html)).toBe('Before.First line.Second line.Author.After.');
    }
  );

  test('respects self-closing source wrappers', () => {
    const result = parseEntry(
      'Example',
      '<h2 class="hw">Example</h2><div class="cs"/><h2 class="hw">Example</h2><div class="def">Second meaning.</div>'
    );
    expect(result.homographs).toHaveLength(2);
    expect(text(result.homographs[1].content)).toBe('Second meaning.');
  });
});
