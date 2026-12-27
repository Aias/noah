import { tieSuffixes } from '~/(dictionary)/format';
import { FRONT_MATTER_FILE, numberedParts, readBlocks } from '~/lib/printed-blocks';

export const dynamic = 'force-static';

interface Address {
  section: string;
  part: string;
}

const readParts = () => numberedParts(readBlocks(FRONT_MATTER_FILE));

export function generateStaticParams(): Address[] {
  return Array.from(readParts().keys(), (address) => {
    const [section, part] = address.split('/');
    return { section, part };
  });
}

export async function GET(_request: Request, { params }: { params: Promise<Address> }) {
  const { section, part } = await params;
  const html = readParts().get(`${section}/${part}`);
  return html ? new Response(tieSuffixes(html)) : new Response(null, { status: 404 });
}
