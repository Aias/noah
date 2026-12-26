import { apiKeyClient } from '@better-auth/api-key/client';
import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import { createAuthClient } from 'better-auth/client';

export const authClient = createAuthClient({ plugins: [apiKeyClient(), oauthProviderClient()] });

const GOOGLE = {
  provider: 'google',
  callbackURL: '/connect',
  errorCallbackURL: '/connect',
} as const;

/** Goes to Google and comes back to `/connect`, or to the app that sent the reader here. */
export async function signIn(): Promise<void> {
  await authClient.signIn.social(GOOGLE);
}

/** Signs in over the page, in a window that `/connect` closes. */
export async function signInOverPage(): Promise<void> {
  // A browser allows the window only during the click.
  const popup = open('', 'sign-in', 'popup,width=480,height=640') ?? window;
  const { data } = await authClient.signIn.social({ ...GOOGLE, disableRedirect: true });
  if (data?.url) popup.location.assign(data.url);
  else popup.close();
}
