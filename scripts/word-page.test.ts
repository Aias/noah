import { expect, test } from 'bun:test';
import { parseEntry } from './parse-entry';
import { wordPage } from './word-page';

test('opens the dictionary at the entry that a reference or a synonym means', () => {
  const entry = parseEntry(
    'Isobar',
    '<h2 class="hw">I′so-bar</h2><div class="def">A line. See <span class="er">Isobars</span> and <span class="er">Nowhere</span>.</div>'
  );
  const synonym = { word: 'line', slug: 'line', sources: ['definition' as const] };
  const { page } = wordPage(
    entry,
    new Map([['isobar', { synonyms: [synonym], opposites: [], related: [] }]]),
    (slug) => (slug === 'isobars' ? 'isobar' : undefined)
  );
  expect(page.html).toContain('<a class="er" href="/#isobar">Isobars</a>');
  expect(page.html).toContain('<a class="er">Nowhere</a>');
  expect(page.html).toContain('<a href="/#line">line</a>');
});
