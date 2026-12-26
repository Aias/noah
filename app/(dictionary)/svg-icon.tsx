import type { ReactNode } from 'react';

interface IconProps {
  label: string;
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
      role="img"
      aria-label={label}
      className={className}
    >
      {children}
    </svg>
  );
}
