import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Ensure the runtime-read markdown sources ship inside the serverless functions
  // (loadProfile / loadBaseCv read these from process.cwd()).
  outputFileTracingIncludes: {
    '/api/cron/fetch': ['./profile.md', './cv-base.md'],
    '/api/telegram/webhook': ['./cv-base.md', './profile.md'],
  },
};

export default nextConfig;
