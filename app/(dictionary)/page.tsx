import './dictionary.css';
import './rail.css';
import './title-page.css';
import { getPairs, getTextChunks } from '~/lib/db.server';
import { Dictionary } from './dictionary';

export default function DictionaryPage() {
  return <Dictionary chunks={getTextChunks()} pairs={getPairs()} />;
}
