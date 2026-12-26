import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { authClient } from '~/lib/auth-client';
import { keepBookmarks } from './bookmarks';

interface Access {
  id: string;
  name: string;
  detail: string;
}

async function readKeys(): Promise<Access[]> {
  const { data } = await authClient.apiKey.list();
  return (data?.apiKeys ?? []).map(({ id, name, start }) => ({
    id,
    name: name ?? '',
    detail: `${start}…`,
  }));
}

async function readApps(): Promise<Access[]> {
  const { data } = await authClient.oauth2.getConsents();
  return Promise.all(
    (data ?? []).map(async ({ id, clientId }) => {
      const app = await authClient.oauth2.publicClient({ query: { client_id: clientId } });
      return { id, name: app.data?.client_name ?? '', detail: new URL(clientId).host };
    })
  );
}

function AccessList({
  items,
  action,
  onRemove,
}: {
  items: ReadonlyArray<Access>;
  action: string;
  onRemove: (id: string) => void;
}) {
  return (
    <ul>
      {items.map(({ id, name, detail }) => (
        <li key={id} className="flex items-baseline gap-2 py-1">
          {name}
          <span className="flex-1 text-sm text-muted-foreground">{detail}</span>
          <button
            type="button"
            aria-label={`${action} ${name}`}
            className="cursor-pointer text-sm text-muted-foreground hover:text-accent"
            onClick={() => onRemove(id)}
          >
            {action}
          </button>
        </li>
      ))}
    </ul>
  );
}

const HEADING = 'mt-5 mb-1 text-sm text-muted-foreground';
const FIELD = 'rounded-xs border border-border bg-background px-3 py-1.5';

/** The keys and apps that may use the reader's bookmarks. */
export function AccountDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [keys, setKeys] = useState<Access[]>([]);
  const [apps, setApps] = useState<Access[]>([]);
  /** The key made last, which the server shows only once. */
  const [created, setCreated] = useState<{ id: string; key: string }>();

  async function load() {
    const [keys, apps] = await Promise.all([readKeys(), readApps()]);
    setKeys(keys);
    setApps(apps);
  }

  useEffect(() => {
    dialog.current?.showModal();
    void load();
  }, []);

  async function createKey(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { currentTarget: form } = event;
    const name = new FormData(form).get('name');
    if (typeof name !== 'string') return;
    const { data } = await authClient.apiKey.create({ name });
    setCreated(data ?? undefined);
    form.reset();
    await load();
  }

  async function deleteAccount() {
    if (!confirm('Delete your account? Your bookmarks will stay in this browser.')) return;
    await authClient.deleteUser();
    keepBookmarks();
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="API and apps"
      onClose={onClose}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="m-auto w-[min(28rem,100vw-2rem)] rounded-xs border border-border bg-background text-base text-foreground backdrop:bg-background/60"
    >
      <div className="px-5 pt-1 pb-4">
        <h2 className={HEADING}>API keys</h2>
        <AccessList
          items={keys}
          action="Delete"
          onRemove={(keyId) => void authClient.apiKey.delete({ keyId }).then(load)}
        />
        {created && keys.some(({ id }) => id === created.id) && (
          <output className={`${FIELD} my-1 block font-mono text-sm break-all select-all`}>
            {created.key}
          </output>
        )}
        <form className="mt-1 flex gap-2" onSubmit={(event) => void createKey(event)}>
          <input
            name="name"
            required
            maxLength={32}
            autoComplete="off"
            aria-label="Name of the key"
            placeholder="Name"
            className={`${FIELD} min-w-0 flex-1`}
          />
          <button type="submit" className={`${FIELD} cursor-pointer hover:bg-muted`}>
            Create key
          </button>
        </form>
        <h2 className={HEADING}>Connected apps</h2>
        <AccessList
          items={apps}
          action="Disconnect"
          onRemove={(id) => void authClient.oauth2.deleteConsent({ id }).then(load)}
        />
        <p className="py-1">
          MCP address{' '}
          <code className="font-mono text-sm wrap-anywhere select-all">
            {new URL('/mcp', location.href).href}
          </code>
        </p>
        <footer className="mt-5 flex justify-between text-sm text-muted-foreground">
          <a href="https://github.com/Aias/noah#api" className="hover:text-foreground">
            Documentation
          </a>
          <button
            type="button"
            className="cursor-pointer hover:text-accent"
            onClick={() => void deleteAccount()}
          >
            Delete account
          </button>
        </footer>
      </div>
    </dialog>
  );
}
