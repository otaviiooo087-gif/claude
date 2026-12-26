// Para publicar numa subpasta (ex: GitHub Pages do tipo usuario.github.io/painel), defina BASE_PATH=/painel no build.
const basePath = process.env.BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
};

module.exports = nextConfig;
