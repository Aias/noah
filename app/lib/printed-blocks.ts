import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const FRONT_MATTER_FILE = join(process.cwd(), 'src', 'front-matter.jsonl');

/** A heading, paragraph or table of the printed book outside the entries. */
export interface Block {
  /** Its address. The blocks after it without one belong to the same place. */
  id?: string;
  html: string;
}

function isBlock(value: unknown): value is Block {
  return (
    value !== null &&
    typeof value === 'object' &&
    'html' in value &&
    typeof value.html === 'string' &&
    (!('id' in value) || typeof value.id === 'string')
  );
}

/** A section that the book prints before the entries. */
export interface Section {
  id: string;
  title: string;
  /** From its title to the next one. */
  blocks: Block[];
}

export function readBlocks(file: string): Block[] {
  return readFileSync(file, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => {
      const block: unknown = JSON.parse(line);
      if (!isBlock(block)) throw new Error(`Invalid line in ${file}: ${line.slice(0, 80)}`);
      return block;
    });
}

export function readFrontMatter(): Section[] {
  const sections: Section[] = [];
  for (const block of readBlocks(FRONT_MATTER_FILE)) {
    const { id, html } = block;
    if (id && !id.includes('/'))
      sections.push({
        id,
        title: html.replace(/<[^>]*>/g, '').replace(/\.$/, ''),
        blocks: [block],
      });
    else sections[sections.length - 1].blocks.push(block);
  }
  return sections;
}

/** The numbered parts among some blocks by address, each with its number as a link to its place. */
export function numberedParts(blocks: ReadonlyArray<Block>): Map<string, string> {
  return new Map(
    blocks.flatMap(({ id, html }) =>
      id && /\/\d/.test(id)
        ? [[id, html.replace(/(?:§ )?<b>.*?<\/b>/, `<a href="#/${id}">$&</a>`)]]
        : []
    )
  );
}
