import '../(dictionary)/synonyms.css';
import './entry.css';
import './word-page.css';
import { Icon } from '~/(dictionary)/svg-icon';
import { HomeLink } from '~/home-link';

/** The page that `worker/word-page.ts` fills in for each word. */
export default function WordPage() {
  return (
    <>
      <HomeLink />
      <main className="word-page">
        <article />
        <nav className="sticky bottom-0 mt-7 grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-t border-border bg-background py-3 text-base text-muted-foreground *:hover:text-foreground max-sm:gap-2 max-sm:text-[0.9375rem]">
          <a rel="prev" className="flex min-w-0 items-center gap-1">
            <Icon label="Previous word" className="size-4 shrink-0">
              <path d="m9.5 4-4 4 4 4" />
            </Icon>
            <span className="truncate" />
          </a>
          <a
            data-open
            className="rounded-xs border border-muted-foreground/50 px-4 py-2 font-sans text-[0.8125rem] leading-normal text-foreground hover:bg-muted max-sm:px-3"
          >
            Open in the dictionary
          </a>
          <a rel="next" className="flex min-w-0 items-center justify-end gap-1">
            <span className="truncate" />
            <Icon label="Next word" className="size-4 shrink-0">
              <path d="m6.5 4 4 4-4 4" />
            </Icon>
          </a>
        </nav>
      </main>
    </>
  );
}
