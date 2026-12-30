import { HoverPopover } from '~/lib/hover-popover';
import { readOnce } from '~/lib/read-once';
import { ABBREVIATIONS, hrefOf } from './format';

/** What "[App.]" after a caption means. The preface calls the entries "the body of the work". */
const APPENDIX = 'Appendix-only. Not in the body of the work.';
const ABBREVIATION = `.plates mark, a[href^="${hrefOf(ABBREVIATIONS)}"]`;

/** The abbreviation at a place on the page. Some labels print the word in full, without a period. */
function abbreviationAt(target: EventTarget | null): HTMLElement | null {
  const found = target instanceof Element ? target.closest<HTMLElement>(ABBREVIATION) : null;
  return found?.textContent.includes('.') ? found : null;
}

const readMeaning = readOnce(async (address) => {
  if (!address) return APPENDIX;
  const { default: labels } = await import('~/data/labels.json');
  return labels.find(({ slug }) => address === hrefOf(ABBREVIATIONS + slug))?.meaning;
});

const readAbbreviation = (source: HTMLElement) => readMeaning(source.getAttribute('href') ?? '');

/** Shows what an abbreviation stands for beside it. */
export function AbbreviationTooltip() {
  return (
    <HoverPopover
      sourceAt={abbreviationAt}
      read={readAbbreviation}
      role="tooltip"
      className="popout tooltip scheme-dark dark:scheme-light"
    />
  );
}
