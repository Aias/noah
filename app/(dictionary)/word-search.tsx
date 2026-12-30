import { commandKey } from '~/lib/platform';
import { SearchField, type Open } from './search-field';
import { searchWords } from './words';

export function WordSearch({
  onOpen,
  onSearchText,
}: {
  onOpen: Open;
  /** Hears the text to look for in the full text instead. */
  onSearchText?: (text: string) => void;
}) {
  return (
    <SearchField
      label="Look up a word"
      none="No entries found"
      search={searchWords}
      listClassName="max-h-64 py-1"
      heading={({ isSimilar }) => (isSimilar ? 'Similar spelling' : undefined)}
      more={
        onSearchText && {
          label: (text) => (
            <>
              <span className="min-w-0 truncate">
                Search full text for “
                <span className="text-foreground">{text.replace(/["“”]/g, '').trim()}</span>”
              </span>
              <kbd className="font-sans max-sm:hidden">{commandKey('F')}</kbd>
            </>
          ),
          onChoose: onSearchText,
        }
      }
      onOpen={({ slug }, isThesaurus) => onOpen(slug, isThesaurus)}
    >
      {({ key, partsOfSpeech: [partOfSpeech] }) => (
        <div className="flex items-baseline gap-2 px-4 py-1.5">
          {key}
          {partOfSpeech && (
            <span className="text-sm text-muted-foreground italic">{partOfSpeech}</span>
          )}
        </div>
      )}
    </SearchField>
  );
}
