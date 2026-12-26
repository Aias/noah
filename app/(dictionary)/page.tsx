import './dictionary.css';
import './rail.css';
import './title-page.css';
import chunks from '~/data/chunks.json';
import { getPairs } from '~/lib/db.server';
import { Dictionary } from './dictionary';

export default function DictionaryPage() {
  return <Dictionary chunks={chunks} pairs={getPairs()} />;
}
