import node from '@astrojs/node';
import { defineConfig, passthroughImageService } from 'astro/config';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone', bodySizeLimit: 64 * 1024 }),
  // The middleware compares Origin with WEBSITE_URL instead: behind a TLS proxy Astro does not know the public address.
  security: { checkOrigin: false },
  trailingSlash: 'ignore',
  compressHTML: true,
  // Everything is a file of its own, so the content security policy needs no inline scripts.
  build: { inlineStylesheets: 'never' },
  // Images come ready from Core. Bundling every package keeps node_modules out of the container.
  image: { service: passthroughImageService() },
  vite: { build: { assetsInlineLimit: 0 }, ssr: { noExternal: process.argv.includes('build') || undefined } },
  devToolbar: { enabled: false },
});
