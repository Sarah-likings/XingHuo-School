/** @type {import('next').NextConfig} */
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:8000';

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 同一个源转发到 FastAPI：浏览器的 httpOnly Cookie 才能自动带上（避免 CORS 与跨站 Cookie 问题）
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_BASE_URL}/api/:path*` },
      { source: '/openapi.json', destination: `${API_BASE_URL}/openapi.json` },
    ];
  },
  experimental: {
    typedRoutes: false,
  },
};

export default nextConfig;
