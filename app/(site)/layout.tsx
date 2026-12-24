import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { SearchBar } from '~/components/search-bar';
import { ThemeToggle } from '~/components/theme-toggle';

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="mx-auto w-full max-w-2xl shrink-0 px-4 pt-12 pb-8 sm:pt-8">
        <Link href="/" className="mb-4 block text-center text-4xl font-bold">
          Webster&rsquo;s 1913
        </Link>
        <Suspense>
          <SearchBar />
        </Suspense>
        <nav className="mt-2 text-right text-sm">
          <Link href="/authors" className="text-muted-foreground hover:text-foreground">
            Authors
          </Link>
        </nav>
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-2xl grow scroll-fade scroll-pt-10 scrollbar-none overflow-y-auto px-4 pb-8 has-data-wide:max-w-6xl">
        {children}
      </main>
    </div>
  );
}
