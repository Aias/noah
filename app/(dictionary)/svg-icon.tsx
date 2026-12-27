import type { ReactNode } from 'react';

interface IconProps {
  /** Its name, unless words beside it say the same. */
  label?: string;
  className?: string;
  children: ReactNode;
}

export function Icon({ label, className, children }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      role={label && 'img'}
      aria-label={label}
      aria-hidden={!label}
      className={className}
    >
      {children}
    </svg>
  );
}
