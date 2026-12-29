import { describe, expect, test } from 'bun:test';
import * as cheerio from 'cheerio';
import { entrySource } from './test-fixtures';

const entryDocument = (key: string) => cheerio.load(entrySource(key));

describe('historical sense numbering', () => {
  test('retains all three A priori senses', () => {
    const $ = entryDocument('A priori');
    expect(
      $('.sn')
        .map((_, element) => $(element).text().trim())
        .get()
    ).toEqual(['1.', '2.', '3.']);
    expect($('.def').eq(1).text()).toBe('Presumptive; presumptively; without examination.');
  });

  test.each(['Menu', 'Cocoanut', 'Starchy', 'Coverage'])(
    '%s keeps its original unnumbered definitions',
    (key) => {
      const $ = entryDocument(key);
      expect($('.sn')).toHaveLength(0);
      expect($('.def').length).toBeGreaterThan(0);
    }
  );

  test('uses Parameter original mathematics and crystallography sense numbers', () => {
    const $ = entryDocument('Parameter');
    expect(
      $('.sn')
        .map((_, element) => $(element).text().trim())
        .get()
    ).toEqual(['1.', '2.']);
  });

  test('keeps the shell and toy labels under the Noah’s ark compound', () => {
    const $ = entryDocument('Noah');
    expect(
      $('.cs .sd')
        .map((_, element) => $(element).text().trim())
        .get()
    ).toEqual(['(a)', '(b)']);
  });

  test('restores Mannite original first sense without renumbering the second', () => {
    const $ = entryDocument('Mannite');
    expect(
      $('.sn')
        .map((_, element) => $(element).text().trim())
        .get()
    ).toEqual(['1.', '2.']);
    expect($('.def').first().text()).toContain('Fraxinus ornus');
    expect($('.def').last().text()).toContain('efflorescence');
  });

  test('restores both original lettered Moor fowl meanings', () => {
    const $ = entryDocument('Moor fowl');
    expect(
      $('.sd')
        .map((_, element) => $(element).text().trim())
        .get()
    ).toEqual(['(a)', '(b)']);
    expect($('.def').first().text()).toContain('European ptarmigan');
    expect($('.def').last().text()).toContain('European heath grouse');
  });
});
