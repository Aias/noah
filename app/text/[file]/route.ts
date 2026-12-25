import { getText, getTextChunks } from '~/lib/db.server';

export const dynamic = 'force-static';

export function generateStaticParams(): Array<{ file: string }> {
  return getTextChunks().map(({ file }) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const text = getText((await params).file);
  return text === undefined ? new Response(null, { status: 404 }) : new Response(text);
}
