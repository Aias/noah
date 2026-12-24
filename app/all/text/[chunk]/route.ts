import { getTextChunk, getTextChunks } from '~/lib/db.server';

export const dynamic = 'force-static';

export function generateStaticParams(): Array<{ chunk: string }> {
  return getTextChunks().map((_, chunk) => ({ chunk: String(chunk) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ chunk: string }> }) {
  const text = getTextChunk(Number((await params).chunk));
  return text === null ? new Response(null, { status: 404 }) : new Response(text);
}
