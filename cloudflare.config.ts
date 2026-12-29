import { bindings, defineConfig } from 'cf/config';

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: 'noah',
    compatibilityDate: '2026-12-25',
    compatibilityFlags: ['global_fetch_strictly_public'],
    entrypoint: 'worker/index.ts',
    previewUrls: true,
    assets: {
      notFoundHandling: '404-page',
      runWorkerFirst: ['/api/*', '/entry', '/entry/*', '/mcp', '/.well-known/*'],
    },
    domains: ['noah.barnsworthburning.net'],
    env: {
      ORIGIN: bindings.text('https://noah.barnsworthburning.net'),
      ASSETS: bindings.assets(),
      AI: bindings.ai(),
      FILES: bindings.r2({ name: 'noah' }),
      TYPESAFE_API_KEY: !isPreview && bindings.secret(),
      BETTER_AUTH_SECRET: !isPreview && bindings.secret(),
      GOOGLE_CLIENT_ID: !isPreview && bindings.secret(),
      GOOGLE_CLIENT_SECRET: !isPreview && bindings.secret(),
      GITHUB_CLIENT_ID: !isPreview && bindings.secret(),
      GITHUB_CLIENT_SECRET: !isPreview && bindings.secret(),
      DB: !isPreview && bindings.d1({ name: 'noah', id: 'be639171-9e8f-498d-a78d-96eb24c243b3' }),
    },
  },
}));
