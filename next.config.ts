import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  experimental: { agentUpgrade: false },
  serverExternalPackages: ['better-sqlite3'],
};

export default nextConfig;
