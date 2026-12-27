import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const API = 'http://localhost:8787';

export default function nextConfig(phase: string): NextConfig {
  const config: NextConfig = {
    devIndicators: false,
    experimental: { agentUpgrade: false },
  };
  if (phase !== PHASE_DEVELOPMENT_SERVER) return { ...config, output: 'export' };
  return {
    ...config,
    rewrites: () =>
      Promise.resolve(
        ['/api/:path*', '/entry/:path*', '/mcp', '/.well-known/:path*'].map((source) => ({
          source,
          destination: API + source,
        }))
      ),
  };
}
