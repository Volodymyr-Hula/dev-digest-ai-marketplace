import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';

// GitHub Pages cannot be told to send headers, so the policy is part of the page.
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'", "font-src 'self'",
  "connect-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

/** Build only: the dev server needs inline scripts, which the policy forbids. */
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
};

/** A site without its data would look like an empty catalog. */
const requireCatalogData: Plugin = {
  name: 'require-catalog-data',
  apply: 'build',
  buildStart() {
    for (const name of ['index.json', 'releases.json', 'stats.json']) {
      if (!existsSync(fileURLToPath(new URL(`./public/${name}`, import.meta.url)))) {
        this.error(`site/public/${name} is missing. Run "npm run build:index" in the repository root first.`);
      }
    }
  },
};

export default defineConfig({
  base: process.env.SITE_BASE ?? '/dev-digest-ai-marketplace/',
  plugins: [react(), contentSecurityPolicy, requireCatalogData],
  test: {
    environment: 'jsdom',
    exclude: [...configDefaults.exclude, 'e2e/**'],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
