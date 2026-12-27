import { useEffect, useRef } from 'react';
import { hrefOf } from './format';
import { WordSearch } from './word-search';

/** A search field over the page. */
export function SearchDialog({
  onOpen,
  onClose,
}: {
  onOpen: (isThesaurus: boolean) => void;
  onClose: () => void;
}) {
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
      className="mx-auto mt-[20vh] w-[min(28rem,100vw-2rem)] panel text-base backdrop:bg-background/60"
    >
      <WordSearch
        onOpen={(slug, isThesaurus) => {
          dialog.current?.close();
          onOpen(isThesaurus);
          location.assign(hrefOf(slug));
        }}
      />
    </dialog>
  );
}
