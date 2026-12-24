import { useEffect, useRef } from 'react';
import { SearchBar } from '~/components/search-bar';

/** A search bar over the page. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-label="Look up a word"
      onClose={onClose}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="mx-auto mt-[20vh] w-[min(28rem,100vw-2rem)] overflow-visible bg-transparent text-base backdrop:bg-background/60"
    >
      <SearchBar
        openEntry={(slug) => {
          dialog.current?.close();
          location.assign(`#${encodeURIComponent(slug)}`);
        }}
      />
    </dialog>
  );
}
