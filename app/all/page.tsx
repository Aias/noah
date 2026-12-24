import './dictionary.css';
import { getTextChunks } from '~/lib/db.server';
import { Dictionary } from './dictionary';

export default function DictionaryPage() {
  return <Dictionary chunks={getTextChunks()} />;
}
