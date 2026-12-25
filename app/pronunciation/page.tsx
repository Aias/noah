import type { Metadata } from 'next';
import { guideHtml } from '~/lib/pronunciation-guide';

export const metadata: Metadata = { title: 'Guide to Pronunciation – Webster’s 1913' };

export default function PronunciationPage() {
  return (
    <>
      <nav className="text-center text-[0.625rem] leading-7 tracking-[0.18em] text-muted-foreground uppercase">
        <a href="/" className="hover:text-foreground">
          Webster’s 1913
        </a>
      </nav>
      <main className="guide" dangerouslySetInnerHTML={{ __html: guideHtml() }} />
    </>
  );
}
