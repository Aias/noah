import { apiKeyClient } from '@better-auth/api-key/client';
import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import { createAuthClient } from 'better-auth/client';

export const authClient = createAuthClient({ plugins: [apiKeyClient(), oauthProviderClient()] });

/** The accounts that a reader can sign in with. */
export const PROVIDERS = [
  { provider: 'google', name: 'Google' },
  { provider: 'github', name: 'GitHub' },
] as const;

type Provider = (typeof PROVIDERS)[number]['provider'];

const RETURN = { callbackURL: '/connect', errorCallbackURL: '/connect' };

/** Goes to the provider and comes back to `/connect`, or to the app that sent the reader here. */
export async function signIn(provider: Provider): Promise<void> {
  await authClient.signIn.social({ provider, ...RETURN });
}

/** Signs in over the page, in a window that `/connect` closes. */
export async function signInOverPage(provider: Provider): Promise<void> {
  // A browser allows the window only during the click.
  const popup = open('', 'sign-in', 'popup,width=480,height=640') ?? window;
  const { data } = await authClient.signIn.social({ provider, ...RETURN, disableRedirect: true });
  if (data?.url) popup.location.assign(data.url);
  else popup.close();
}
