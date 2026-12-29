import { engraving, type ChunkSummary } from './format';
import { searchPictures } from './pictures';
import { SearchField, type Open } from './search-field';

/** The most pictures that the search shows. */
const MOST_PICTURES = 200;

export function PictureSearch({
  chunks,
  onOpen,
}: {
  chunks: ReadonlyArray<ChunkSummary>;
  onOpen: Open;
}) {
  return (
    <SearchField
      label="Search the illustrations"
      none="No illustrations found"
      search={async (text) => (await searchPictures(text, chunks)).slice(0, MOST_PICTURES)}
      listClassName="picture-results grid max-h-[60vh] grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1 p-2"
      onOpen={({ slug }, isThesaurus) => onOpen(slug, isThesaurus)}
    >
      {({ file, width, height, scale, label }) => (
        <figure className="p-2 text-center text-[0.6875rem] leading-[0.8125rem] [contain-intrinsic-height:8rem] [content-visibility:auto]">
          <div
            className="grid h-20 place-items-center"
            dangerouslySetInnerHTML={{
              __html: engraving(
                { file, description: '', scale },
                `aspect-ratio:${width}/${height};width:min(100%,5rem*${width / height},${width}px)`
              ),
            }}
          />
          <figcaption className="mt-1.5 line-clamp-2 text-balance">{label}</figcaption>
        </figure>
      )}
    </SearchField>
  );
}
