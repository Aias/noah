import { useEffect, useRef, useState } from 'react';
import { SearchBar, useSlash } from '~/components/search-bar';

/** A search bar over the page, which opens when the reader presses /. */
export function SearchDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useSlash(() => setIsOpen(true));

  useEffect(() => {
    if (isOpen) dialog.current?.showModal();
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <dialog
      ref={dialog}
      aria-label="Look up a word"
      onClose={() => setIsOpen(false)}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="mx-auto mt-[20vh] w-[min(28rem,100vw-2rem)] overflow-visible bg-transparent backdrop:bg-background/60"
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
