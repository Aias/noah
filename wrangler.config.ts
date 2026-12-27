import { defineWranglerConfig } from 'wrangler/experimental-config';

export default defineWranglerConfig({
  assetsDirectory: './out',
  rules: [
    { type: 'Text', globs: ['**/*.svg'], fallthrough: true },
    { type: 'Data', globs: ['**/*.woff2'], fallthrough: true },
  ],
});
