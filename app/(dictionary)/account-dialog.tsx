import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { authClient } from '~/lib/auth-client';
import { keepBookmarks } from './bookmarks';
import { Icon } from './svg-icon';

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

const HEADING = 'mt-5 mb-1.5 font-semibold';
/** A box with a button at its end. */
const FIELD = 'flex rounded-xs border border-border leading-5 has-[input:focus]:border-ring';
const FIELD_TEXT = 'min-w-0 flex-1 px-3 py-1.5';
const FIELD_BUTTON = 'w-24 cursor-pointer border-l border-border hover:bg-muted';
const QUIET_BUTTON = 'cursor-pointer text-muted-foreground hover:text-accent';

function CopyField({ label, value }: { label: string; value: string }) {
  const [isCopied, setIsCopied] = useState(false);
  return (
    <div className={FIELD}>
      <output aria-label={label} className={`${FIELD_TEXT} truncate select-all`}>
        {value}
      </output>
      <button
        type="button"
        className={FIELD_BUTTON}
        onClick={() => void navigator.clipboard.writeText(value).then(() => setIsCopied(true))}
      >
        {isCopied ? 'Copied' : 'Copy'}
      </button>
    </div>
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
    <ul className="divide-y divide-border">
      {items.map(({ id, name, detail }) => (
        <li key={id} className="flex items-baseline gap-2 py-2">
          {name}
          <span className="flex-1 text-muted-foreground">{detail}</span>
          <button
            type="button"
            aria-label={`${action} ${name}`}
            className={QUIET_BUTTON}
            onClick={() => onRemove(id)}
          >
            {action}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The keys and apps that may use the reader's bookmarks. */
export function AccountDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [keys, setKeys] = useState<Access[]>([]);
  const [apps, setApps] = useState<Access[]>([]);
  /** The key made last, which the server shows only once. */
  const [created, setCreated] = useState<{ id: string; key: string }>();
  const [isDeleting, setIsDeleting] = useState(false);
  const close = () => dialog.current?.close();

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
    await authClient.deleteUser();
    keepBookmarks();
    close();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="account-dialog-title"
      onClose={onClose}
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="m-auto w-[min(28rem,100vw-2rem)] panel font-sans text-[0.8125rem] backdrop:bg-background/60"
    >
      <div className="px-5 py-4">
        <header className="flex items-center justify-between">
          <h2 id="account-dialog-title" className="text-base font-semibold">
            API and apps
          </h2>
          <button type="button" className={`-m-2 p-2 ${QUIET_BUTTON}`} onClick={close}>
            <Icon label="Close" className="size-4">
              <path d="m3.5 3.5 9 9m0-9-9 9" />
            </Icon>
          </button>
        </header>
        <h3 className={HEADING}>API keys</h3>
        <form className={FIELD} onSubmit={(event) => void createKey(event)}>
          <input
            name="name"
            required
            maxLength={32}
            autoComplete="off"
            aria-label="Name of the key"
            placeholder="Name"
            className={`${FIELD_TEXT} outline-none max-sm:text-base`}
          />
          <button type="submit" className={FIELD_BUTTON}>
            Create key
          </button>
        </form>
        {created && keys.some(({ id }) => id === created.id) && (
          <div className="mt-2">
            <CopyField key={created.id} label="New key" value={created.key} />
          </div>
        )}
        <AccessList
          items={keys}
          action="Delete"
          onRemove={(keyId) => void authClient.apiKey.delete({ keyId }).then(load)}
        />
        <h3 className={HEADING}>MCP address</h3>
        <CopyField label="MCP address" value={new URL('/mcp', location.href).href} />
        {apps.length > 0 && <h3 className={HEADING}>Connected apps</h3>}
        <AccessList
          items={apps}
          action="Disconnect"
          onRemove={(id) => void authClient.oauth2.deleteConsent({ id }).then(load)}
        />
        <footer className="mt-5 flex justify-end gap-4 border-t border-border pt-3 text-muted-foreground">
          {isDeleting ? (
            <>
              <p className="flex-1">Your bookmarks will stay in this browser.</p>
              <button type="button" className={QUIET_BUTTON} onClick={() => setIsDeleting(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="cursor-pointer font-semibold text-accent"
                onClick={() => void deleteAccount()}
              >
                Delete account
              </button>
            </>
          ) : (
            <>
              <a href="https://github.com/Aias/noah#api" className="mr-auto hover:text-foreground">
                Documentation
              </a>
              <button type="button" className={QUIET_BUTTON} onClick={() => setIsDeleting(true)}>
                Delete account
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  );
}
