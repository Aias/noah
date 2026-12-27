import { useEffect, useRef, type ReactNode } from 'react';
import { hrefOf } from './format';
import type { Open } from './search-field';

/** A search over the page. */
export function SearchDialog({
  label,
  className,
  children,
  onOpen,
  onClose,
}: {
  label: string;
  className: string;
  children: (open: Open) => ReactNode;
  onOpen: (isThesaurus: boolean) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onClose={onClose}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className={`mx-auto panel text-base backdrop:bg-background/60 ${className}`}
    >
      {children((slug, isThesaurus = false) => {
        dialog.current?.close();
        onOpen(isThesaurus);
        location.assign(hrefOf(slug));
      })}
    </dialog>
  );
}
