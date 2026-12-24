import { Database } from 'bun:sqlite';
import { join } from 'node:path';
import {
  BOLD,
  ENTRY,
  filingKey,
  ITALIC,
  LATER,
  LINK,
  MUTED,
  PICTURE,
  SMALL_CAPS,
  STYLE_BASE,
  SUBSCRIPT,
  SUPERSCRIPT,
  SYLLABLE,
  TIE,
} from '../app/all/format';
import { normalizeLookup } from '../app/lib/lookup';
import type { DictionaryEntry, HeaderPart, LexicalBlock } from '../app/lib/types';
import { Syllables } from './syllables';

const CHUNK_CHARACTERS = 64_000;

const ITALIC_CLASSES = new Set(
  'altname altnpluf ant asp au class contr cref ets etsep ex examp fam fld gen isa mark member ord part parts phylum pluf pos prod ptcl qau sig spn stype subfam subord suborder uex var varn'.split(
    ' '
  )
);
const BOLD_CLASSES = new Set('adjf bold col colf conjf decf plw singw universbold wf'.split(' '));
const ENTITIES = new Map([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&nbsp;', ' '],
]);

interface OpenTag {
  tag: string;
  style: number;
  hidden: boolean;
}

/** The text of an entry with style switches, one line for each homograph. */
class EntryText {
  text = '';
  private style = 0;

  add(value: string, style: number): void {
    const words = value.replace(/[^\S\u00A0]+/g, ' ');
    if (!words) return;
    if (this.style !== style) {
      this.text += String.fromCharCode(STYLE_BASE + style);
      this.style = style;
    }
    this.text += words;
  }

  addHtml(html: string, base: number): void {
    const open: OpenTag[] = [{ tag: '', style: base, hidden: false }];
    for (const [token, close, tag, attributes] of html.matchAll(
      /<(\/?)([a-z0-9]+)([^>]*)>|&[a-z]+;|[^<&]+/g
    )) {
      const { style, hidden } = open[open.length - 1];
      if (!tag) {
        if (!hidden) this.add(ENTITIES.get(token) ?? token, style);
      } else if (tag === 'br' || tag === 'img') {
        this.add(' ', style);
      } else if (close) {
        if (tag === 'a') this.text += LINK + LINK;
        if (/^(?:t[dhr]|caption|div|blockquote|table)$/.test(tag)) this.add(' ', style);
        open.pop();
      } else {
        const classes = attributes.match(/class="([^"]*)"/)?.[1].split(' ') ?? [];
        open.push({
          tag,
          style: tagStyle(tag, classes, style),
          hidden: hidden || classes.includes('pr-full'),
        });
        const href = tag === 'a' && attributes.match(/href="\/entry\/([^"#]*)/)?.[1];
        if (href) this.text += LINK + decodeURIComponent(href) + LINK;
      }
    }
  }

  addPicture(html: string): void {
    const image = html.match(/src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)"/);
    if (!image) throw new Error(`A picture without a size or description: ${html}`);
    const caption = new EntryText();
    caption.addHtml(html.match(/<figcaption>(.*)<\/figcaption>/s)?.[1] ?? '', 0);
    const description = new EntryText();
    description.addHtml(image[4], 0);
    this.text += [
      '',
      [image[1], image[2], image[3], description.text].join('|'),
      caption.text.trim(),
      '',
    ].join(PICTURE);
  }

  endParagraph(): void {
    this.text = `${this.text.trimEnd()}\n`;
    this.style = 0;
  }
}

function tagStyle(tag: string, classes: string[], outer: number): number {
  let style = outer;
  if (classes.includes('plain')) style &= ~(ITALIC | BOLD | SMALL_CAPS);
  if (classes.includes('pr')) style &= ~BOLD;
  if (classes.includes('qex')) style &= ~MUTED;
  if (classes.includes('later')) style |= LATER;
  if (classes.includes('sc') || classes.includes('er')) style |= SMALL_CAPS;
  if (tag === 'em' || classes.some((name) => ITALIC_CLASSES.has(name))) style |= ITALIC;
  if (tag === 'strong' || tag === 'th' || classes.some((name) => BOLD_CLASSES.has(name)))
    style |= BOLD;
  if (tag === 'sup') style |= SUPERSCRIPT;
  if (tag === 'sub') style |= SUBSCRIPT;
  return style;
}

function addHeader(text: EntryText, parts: ReadonlyArray<HeaderPart>): void {
  for (const [i, part] of parts.entries()) {
    const content = 'text' in part ? part.text : part.html;
    if (i > 0 && !/^[,.;:!?)]/.test(content)) text.add(' ', 0);
    const style =
      part.kind === 'headword'
        ? BOLD
        : part.kind === 'partOfSpeech'
          ? MUTED | ITALIC
          : part.kind === 'inline'
            ? 0
            : MUTED;
    if (part.html) text.addHtml(part.html, style);
    else if ('text' in part) text.add(part.text, style);
  }
  text.add(' ', 0);
}

function addContent(text: EntryText, blocks: ReadonlyArray<LexicalBlock>): void {
  for (const block of blocks) {
    switch (block.kind) {
      case 'sense':
        text.add(' ', 0);
        text.add(block.number, BOLD | (block.numberLater ? LATER : 0));
        text.add(TIE, 0);
        addContent(text, block.content);
        break;
      case 'compound': {
        text.add(' — ', 0);
        text.addHtml(block.headwordHtml, 0);
        const next = block.content.find((child) => child.kind !== 'figure');
        if (next && (!('html' in next) || !/^[\s,.;:!?)]/.test(next.html))) text.add(' ', 0);
        addContent(text, block.content);
        break;
      }
      case 'section':
        text.add(' ', 0);
        addContent(text, block.content);
        break;
      case 'quotation':
        text.add(' ', 0);
        text.addHtml(block.html, MUTED | ITALIC);
        for (const [i, author] of block.authors.entries()) {
          text.add(' ', 0);
          text.addHtml(block.authorsHtml?.[i] ?? author, MUTED);
        }
        break;
      case 'figure':
        text.addPicture(block.html);
        break;
      case 'definition':
      case 'text':
        text.addHtml(block.html, 0);
        break;
      default:
        text.add(' ', 0);
        text.addHtml(block.html, block.kind === 'label' ? MUTED | ITALIC : MUTED);
    }
  }
}

export function entryText(entry: DictionaryEntry): string {
  const text = new EntryText();
  for (const homograph of entry.homographs) {
    addHeader(text, homograph.header);
    addContent(text, homograph.content);
    text.endParagraph();
  }
  return (
    ENTRY +
    entry.slug +
    ENTRY +
    text.text
      .replace(/☞ /g, `☞${TIE}`)
      .replace(/ (?=[\uE000-\uF000]* )/g, '')
      .replace(/ (?=[\uE000-\uE0FF]*[,.;:])/g, '')
  );
}

function markSyllables(text: string, syllables: Syllables): string {
  const seen = new Set<string>();
  return text.replace(
    /\uF000[^\uF000]*\uF000|\uF001[^\uF001]*\uF001|\uF002[^\uF002]*\uF002[^\uF002]*\uF002|[^ \n\u00A0\uE000-\uF002]+/g,
    (part) => {
      if (/^[\uF000-\uF002]/.test(part) || seen.has(part)) return part;
      seen.add(part);
      return syllables.mark(part, SYLLABLE);
    }
  );
}

/** Makes the links that name another spelling of a word name its entry. */
function resolveLinks(text: string, db: Database): string {
  const find = db.query<{ slug: string }, [string, string]>(
    'SELECT slug FROM entries WHERE slug = ? OR key = (SELECT key FROM aliases WHERE normalized_key = ?) ORDER BY slug = ?1 DESC'
  );
  return text.replace(/\uF000([^\uF000]*)\uF000/g, (link, slug: string) => {
    const entry = slug && find.get(slug, normalizeLookup(slug.replace(/_/g, ' ')));
    return entry ? LINK + entry.slug + LINK : link;
  });
}

export function writeTextChunks(db: Database): number {
  db.run('DROP TABLE IF EXISTS text_chunks');
  db.run(
    'CREATE TABLE text_chunks (id INTEGER PRIMARY KEY, first TEXT NOT NULL, headword TEXT NOT NULL, characters INTEGER NOT NULL, text TEXT NOT NULL)'
  );
  const insert = db.prepare('INSERT INTO text_chunks VALUES (?, ?, ?, ?, ?)');
  const order = db
    .query<{ key: string; slug: string }, []>('SELECT key, slug FROM entries')
    .all()
    .map(({ key, slug }) => ({ key, filing: filingKey(slug) }))
    .sort((a, b) =>
      a.filing < b.filing ? -1 : a.filing > b.filing ? 1 : a.key.length - b.key.length
    );
  const read = db.query<{ data: string }, [string]>('SELECT data FROM entries WHERE key = ?');
  const syllables = new Syllables();
  for (const { data } of db.query<{ data: string }, []>('SELECT data FROM entries').iterate()) {
    const entry: DictionaryEntry = JSON.parse(data);
    syllables.add(entry);
  }
  let id = 0;
  let first = order[0];
  let previous = first;
  let text = '';
  let characters = 0;
  const finish = () => {
    insert.run(id++, first.filing, first.key, characters, markSyllables(text, syllables));
    text = '';
    characters = 0;
  };
  db.transaction(() => {
    for (const entry of order) {
      if (characters >= CHUNK_CHARACTERS && entry.filing !== previous.filing) {
        finish();
        first = entry;
      }
      const row = read.get(entry.key);
      if (!row) continue;
      const data: DictionaryEntry = JSON.parse(row.data);
      const added = resolveLinks(entryText(data), db);
      text += added;
      characters += added.replace(/[\uE000-\uF8FF]/g, '').length;
      previous = entry;
    }
    finish();
  })();
  return id;
}

if (import.meta.main) {
  const db = new Database(join(import.meta.dir, '..', 'app', 'data', 'dictionary.db'));
  console.log(`${writeTextChunks(db)} text chunks written`);
  db.close();
}
