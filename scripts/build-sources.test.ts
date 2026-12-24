import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { buildSources, ENTRY_SOURCES_FILE } from './build-sources';

test('the sources of the entries match the dictionary and the ledgers', () => {
  expect(readFileSync(ENTRY_SOURCES_FILE, 'utf8') === buildSources()).toBe(true);
});
