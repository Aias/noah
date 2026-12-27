import type { Metadata } from 'next';
import { HomeLink } from '~/home-link';
import { guideHtml } from '~/lib/pronunciation-guide';

export const metadata: Metadata = { title: 'Guide to Pronunciation' };

export default function PronunciationPage() {
  return (
    <>
      <HomeLink />
      <main className="guide" dangerouslySetInnerHTML={{ __html: guideHtml() }} />
    </>
  );
}
