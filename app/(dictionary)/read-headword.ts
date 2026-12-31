import { chunkFor, ENTRY, type DictionaryChunk } from './format';

/** The text of a headword in a file of the dictionary or the thesaurus, or an empty text if it isn't there. */
export function headwordIn(file: string, id: string): string {
  const [slug, number = '1'] = id.split('/');
  const texts = file.split(ENTRY);
  return texts[texts.indexOf(slug) + 1].split('\n').at(Number(number) - 1) ?? '';
}

/** Reads the text of a headword in the dictionary or the thesaurus. */
export async function readHeadword(
  id: string,
  chunks: ReadonlyArray<DictionaryChunk>,
  isThesaurus = false
): Promise<string> {
  const chunk = chunks[chunkFor(id.split('/')[0], chunks)];
  const response = await fetch(`/text/${(isThesaurus ? chunk.thesaurus : chunk).file}`);
  if (!response.ok) throw new Error(`${id} did not load`);
  return headwordIn(await response.text(), id);
}
