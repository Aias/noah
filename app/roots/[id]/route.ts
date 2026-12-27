import { tieSuffixes } from '~/(dictionary)/format';
import { readRoots } from '~/lib/printed-blocks';

export const dynamic = 'force-static';

export function generateStaticParams(): Array<{ id: string }> {
  return Array.from(readRoots().keys(), (id) => ({ id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const root = readRoots().get((await params).id);
  return root ? new Response(tieSuffixes(root)) : new Response(null, { status: 404 });
}
