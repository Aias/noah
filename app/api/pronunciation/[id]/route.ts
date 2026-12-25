import { partHtml, readGuide } from '~/lib/pronunciation-guide';

export const dynamic = 'force-static';

export function generateStaticParams(): Array<{ id: string }> {
  return readGuide().flatMap(({ id }) => (id ? [{ id }] : []));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const part = readGuide().find((other) => other.id === id);
  return part ? new Response(partHtml(part)) : new Response(null, { status: 404 });
}
