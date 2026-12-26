import type { Metadata } from 'next';
import { Connect } from './connect';

export const metadata: Metadata = { title: 'Sign in – Webster’s 1913', robots: { index: false } };

export default function ConnectPage() {
  return (
    <main className="mx-auto mt-[20vh] w-[min(24rem,100vw-2rem)] text-center font-sans text-balance">
      <Connect />
    </main>
  );
}
