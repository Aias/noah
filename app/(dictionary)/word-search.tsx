import { SearchField, type Open } from './search-field';
import { searchWords } from './words';

export function WordSearch({ onOpen }: { onOpen: Open }) {
  return (
    <SearchField
      label="Look up a word"
      none="No entries found"
      search={searchWords}
      listClassName="max-h-64 py-1"
      onOpen={onOpen}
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
