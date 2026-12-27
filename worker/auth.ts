import { apiKey } from '@better-auth/api-key';
import { cimd } from '@better-auth/cimd';
import { mcp } from '@better-auth/mcp';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { env } from 'cloudflare:workers';
import { database } from './database';

const DAY = 60 * 60 * 24;

/** The address that an app's access is for. */
export const MCP_ADDRESS = `${env.ORIGIN}/mcp`;

export const auth = betterAuth({
  baseURL: env.ORIGIN,
  secret: env.BETTER_AUTH_SECRET,
  database: env.DB,
  socialProviders: {
    google: env.GOOGLE_CLIENT_ID
      ? {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          prompt: 'select_account',
        }
      : undefined,
    github: env.GITHUB_CLIENT_ID
      ? { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET }
      : undefined,
  },
  session: { expiresIn: 90 * DAY, freshAge: 0 },
  user: {
    deleteUser: {
      enabled: true,
      afterDelete: async ({ id }) => {
        await database().prepare('DELETE FROM apikey WHERE referenceId = ?').bind(id).run();
      },
    },
  },
  advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
  // The tokens of a browser would pass for the tokens of an app, which the same key signs.
  disabledPaths: ['/token'],
  plugins: [
    jwt({ disableSettingJwtHeader: true }),
    apiKey({
      defaultPrefix: 'noah_',
      rateLimit: { enabled: false },
      startingCharactersConfig: { charactersLength: 10 },
    }),
    mcp({
      resource: MCP_ADDRESS,
      scopes: ['bookmarks', 'offline_access'],
      loginPage: '/connect',
      consentPage: '/connect',
    }),
    cimd({
      metadataProfile: 'mcp-2026-07-28',
      // `global_fetch_strictly_public` limits it to public addresses.
      fetchClientMetadataResource: (input, init) => fetch(input, { ...init, redirect: 'manual' }),
    }),
  ],
});
