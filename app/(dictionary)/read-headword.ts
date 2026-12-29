import { chunkFor, ENTRY, type DictionaryChunk } from './format';

/** Reads the text of a headword in the dictionary or the thesaurus. */
export async function readHeadword(
  id: string,
  chunks: ReadonlyArray<DictionaryChunk>,
  isThesaurus = false
): Promise<string> {
  const [slug, number = '1'] = id.split('/');
  const chunk = chunks[chunkFor(slug, chunks)];
  const response = await fetch(`/text/${(isThesaurus ? chunk.thesaurus : chunk).file}`);
  if (!response.ok) throw new Error(`${id} did not load`);
  const texts = (await response.text()).split(ENTRY);
  return texts[texts.indexOf(slug) + 1].split('\n')[Number(number) - 1];
}
