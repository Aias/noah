import '../(dictionary)/synonyms.css';
import '../(dictionary)/tooltip.css';
import '../entry/entry.css';
import './floating.css';
import type { Metadata } from 'next';
import chunks from '~/data/chunks.json';
import { FloatingEntry } from './floating-entry';

export const metadata: Metadata = { robots: { index: false } };

export default function FloatingPage() {
  return <FloatingEntry chunks={chunks} />;
}
