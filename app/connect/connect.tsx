'use client';

import { useEffect, useState } from 'react';
import { joinAccount, readAccount, syncBookmarks } from '~/(dictionary)/bookmarks';
import { authClient, PROVIDERS, signIn } from '~/lib/auth-client';

interface App {
  name: string;
  /** The website that vouches for the app, and the one that the reader returns to. */
  hosts: string[];
}

/** The app that asks for the reader's bookmarks. The server checks the address when it answers. */
async function readApp(id: string, address: URLSearchParams): Promise<App> {
  const { data } = await authClient.oauth2.publicClient({ query: { client_id: id } });
  const hosts = [id, address.get('redirect_uri') ?? ''].flatMap(
    (url) => URL.parse(url)?.host ?? []
  );
  return { name: data?.client_name ?? id, hosts: Array.from(new Set(hosts)) };
}

const BUTTON =
  'cursor-pointer rounded-xs border border-border bg-background px-4 py-2 hover:bg-muted';

/** Signs the reader in, and asks whether an app that sent them here may use their bookmarks. */
export function Connect() {
  const [isSignedOut, setIsSignedOut] = useState(false);
  const [app, setApp] = useState<App>();

  useEffect(() => {
    async function start() {
      const address = new URLSearchParams(location.search);
      const id = address.get('client_id');
      const { data } = await authClient.getSession();
      if (data) {
        if (readAccount() !== data.user.email) joinAccount(data.user.email);
        await syncBookmarks();
      }
      if (id && data) setApp(await readApp(id, address));
      else if (id) setIsSignedOut(true);
      else {
        close();
        location.replace('/');
      }
    }
    void start();
  }, []);

  if (isSignedOut)
    return (
      <div className="mx-auto grid w-fit gap-2">
        {PROVIDERS.map(({ provider, name }) => (
          <button
            key={provider}
            type="button"
            className={BUTTON}
            onClick={() => void signIn(provider)}
          >
            Sign in with {name}
          </button>
        ))}
      </div>
    );
  if (!app) return null;
  const answer = (accept: boolean) => void authClient.oauth2.consent({ accept });
  return (
    <>
      <h1 className="text-xl">Let {app.name} read and change your bookmarks?</h1>
      <p className="mt-1 text-muted-foreground">{app.hosts.join(', ')}</p>
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className={BUTTON} onClick={() => answer(false)}>
          Cancel
        </button>
        <button type="button" className={BUTTON} onClick={() => answer(true)}>
          Allow
        </button>
      </div>
    </>
  );
}
