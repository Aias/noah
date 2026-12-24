import Link from 'next/link';
import { searchEntries } from '~/lib/db.server';

interface SearchPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = [q].flat()[0]?.trim();
  if (!query) return null;
  const results = searchEntries(query, 50);

  if (results.length === 0)
    return <p className="text-muted-foreground">No entries found for &ldquo;{query}&rdquo;</p>;
  return (
    <ul className="space-y-1">
      {results.map((result) => (
        <li key={result.key}>
          <Link
            href={`/entry/${result.slug}`}
            className="text-foreground/80 hover:text-foreground hover:underline"
          >
            {result.key}
          </Link>
        </li>
      ))}
    </ul>
  );
}
