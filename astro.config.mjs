// @ts-check
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { SECURITY_HEADERS } from './src/lib/securityHeaders.ts';

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site =
  process.env.SITE_URL ??
  (productionHost
    ? `https://${productionHost.replace(/^https?:\/\//, '')}`
    : 'http://localhost:4321');

/**
 * @astrojs/vercel writes `.vercel/output/config.json` without a global headers
 * route. Inject one after the adapter finishes so every production page and
 * API response gets the hardening headers, including prerendered pages.
 */
function securityHeadersIntegration() {
  return {
    name: 'pokearcade-security-headers',
    hooks: {
      /** @param {{ logger: { info: (message: string) => void } }} params */
      'astro:build:done': async ({ logger }) => {
        const configPath = fileURLToPath(new URL('./.vercel/output/config.json', import.meta.url));
        if (!existsSync(configPath)) return;

        const config = JSON.parse(readFileSync(configPath, 'utf8'));
        /** @type {Array<Record<string, any>>} */
        const routes = Array.isArray(config.routes) ? config.routes : [];
        const filesystemIndex = routes.findIndex((route) => route.handle === 'filesystem');
        const index = filesystemIndex === -1 ? 0 : filesystemIndex;
        routes.splice(index, 0, {
          src: '/(.*)',
          headers: { ...SECURITY_HEADERS },
          continue: true,
        });
        config.routes = routes;
        writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
        logger.info('Added security headers to Vercel output config.');
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site,
  output: 'static',
  adapter: vercel(),
  integrations: [react(), securityHeadersIntegration()],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-src 'none'",
        "img-src 'self' data: blob: https://*.googleusercontent.com https://cdn.jsdelivr.net https://raw.githubusercontent.com https://images.weserv.nl",
        "font-src 'self' data:",
        "connect-src 'self'",
        "manifest-src 'self'",
        "form-action 'self' https://accounts.google.com",
      ],
      styleDirective: {
        resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }],
      },
    },
  },
  server: {
    headers: { ...SECURITY_HEADERS },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
