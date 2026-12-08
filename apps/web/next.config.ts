import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    if (
      process.env.NODE_ENV !== 'development' ||
      process.env.PYTHON_WEB_PREVIEW !== '1'
    ) {
      return [];
    }
    return {
      beforeFiles: [
        {
          source: '/',
          destination: 'http://127.0.0.1:8010/',
        },
        {
          source: '/assets/thinkframe-landing.css',
          destination: 'http://127.0.0.1:8010/assets/thinkframe-landing.css',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};
export default nextConfig;
