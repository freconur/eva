const packageJson = require('./package.json');

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION || packageJson.version,
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/login',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        // Fondos estáticos versionados en WebP: cache inmutable de 1 año en navegador y CDN (App Hosting)
        source: '/:file(login-bg\\.webp|picture-welcome\\.webp)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Recursos estáticos raíz en /public: evita revalidaciones 304 en cada navegación
        source: '/:file(logo\\.png|favicon\\.ico|escudo-puno\\.png|escudo-puno\\.webp|next\\.svg|vercel\\.svg)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=2592000',
          },
        ],
      },
      {
        source: '/robots.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
        ],
      },
    ];
  },
  reactStrictMode: true,
  distDir: process.env.BUILD_DIR || '.next',
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        hostname: "https://console.firebase.google.com/",
      },
    ],
    domains: ['firebasestorage.googleapis.com'],
    // path: `assets/slider/*`,
  },
}

module.exports = nextConfig

