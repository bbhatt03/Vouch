import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['pdfjs-dist'],
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  // Tailwind v4 via the Turbopack loader (this is what create-next-app@16.4.0 scaffolds; no postcss config needed).
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};
export default config;
