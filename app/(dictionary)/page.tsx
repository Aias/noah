import './contents.css';
import './dictionary.css';
import './plates.css';
import './rail.css';
import './side-list.css';
import './text-size-slider.css';
import './title-page.css';
import './tooltip.css';
import chunks from '~/data/chunks.json';
import { getPairs } from '~/lib/db.server';
import { readFrontMatter } from '~/lib/printed-blocks';
import { Dictionary } from './dictionary';

const [{ title, blocks }] = readFrontMatter();
const CONTENTS = `<h1>${title}</h1>${blocks[1].html.replace('/entry/', '#')}`;

export default function DictionaryPage() {
  return <Dictionary contents={CONTENTS} chunks={chunks} pairs={getPairs()} />;
}
