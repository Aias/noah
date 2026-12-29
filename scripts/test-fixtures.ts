import * as cheerio from 'cheerio';
import type { LexicalBlock } from '../app/lib/types.ts';
import { readDictionarySource } from './dictionary-source';
import { parseEntry } from './parse-entry';

const source = readDictionarySource();

export function entrySource(key: string): string {
  const html = source.get(key);
  if (html === undefined) throw new Error(`Missing dictionary entry: ${key}`);
  return html;
}

export function plain(html: string): string {
  return cheerio.load(html, { xml: { xmlMode: false, recognizeSelfClosing: true } }, false).text();
}

export function text(content: ReadonlyArray<LexicalBlock>): string {
  return content
    .map((block) => {
      switch (block.kind) {
        case 'sense':
          return block.number + text(block.content);
        case 'compound':
          return plain(block.headwordHtml) + text(block.content);
        case 'section':
          return text(block.content);
        case 'quotation':
          return plain(block.html) + block.authors.join('');
        default:
          return plain(block.html);
      }
    })
    .join('');
}

export function content(html: string): ReadonlyArray<LexicalBlock> {
  return parseEntry('Example', `<h2 class="hw">Example</h2>${html}`).homographs[0].content;
}
