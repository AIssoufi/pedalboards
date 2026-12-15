import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { deprecations } from 'sass';

// Port of the development server, the one the README and the root `start` script give the admin
const DEV_SERVER_PORT = 3002;
// The local API (`pnpm start:core-service:local`). The development server passes it the /api/*
// requests, so that the admin calls the API on its own origin, as it does once deployed: the
// admin routes send no CORS header (decision 0014)
const LOCAL_API_ORIGIN = 'http://localhost:8080';
const API_PATH = '/api';
// Folder of the production build, the output folder that Cloudflare Pages publishes
const BUILD_FOLDER = 'build';
// Folder of the files that the site serves as they are, some of which the admin shares. The path
// stays a variable: Vite rewrites `new URL` around a literal path into the URL of an asset, which
// the tests of this configuration could not read
const SITE_PUBLIC_PATH = '../pedalboards-frontend/public/';
const SITE_PUBLIC_FOLDER = new URL(SITE_PUBLIC_PATH, import.meta.url);
// Files of the site that the admin serves at the same address, rather than keeping copies:
// - the tab icon, as a vector and at 16, 32 and 48 px, and the home screen icon of iOS: the mark of
//   the logo, as on the site;
// - the script that sets the theme before the first paint. It reads the same `pb-theme` key, so
//   both apps open in the theme last picked on either.
const SHARED_FILES = [
  { fileName: 'favicon.svg', contentType: 'image/svg+xml' },
  { fileName: 'favicon.ico', contentType: 'image/x-icon' },
  { fileName: 'apple-touch-icon.png', contentType: 'image/png' },
  { fileName: 'theme-init.js', contentType: 'text/javascript' }
];
// The shared script that the <head> of the page loads
const THEME_SCRIPT_PATH = '/theme-init.js';
// Status of a deprecation that the installed Sass reports, rather than a future or obsolete one
const ACTIVE_DEPRECATION_STATUS = 'active';
// Every deprecation that Sass reports fails the build and the dev server rather than printing a
// warning, which would hide the next ones (PEDAL-55), as in the site. An update of Sass that
// deprecates a feature of the styles thus fails in its own pull request
const FATAL_SASS_DEPRECATIONS = Object.values(deprecations)
  .filter(({ status }) => status === ACTIVE_DEPRECATION_STATUS)
  .map(({ id }) => id);

/**
 * Reads a shared file of the site.
 *
 * @param {string} fileName - Name of the file in the public folder of the site.
 * @returns {Buffer} Its bytes.
 */
const readSiteFile = fileName => readFileSync(new URL(fileName, SITE_PUBLIC_FOLDER));

/**
 * Serves the SHARED_FILES of the site at the same addresses and writes them into the build. Then
 * loads the theme script from the <head> of the page, as a classic script that runs before the
 * first paint, since a Content Security Policy refuses inline scripts. The tag is added after Vite
 * has read the page, which would otherwise warn that it cannot bundle a classic script.
 *
 * @returns {import('vite').Plugin} The plugin.
 */
const sharedSiteFiles = () => ({
  name: 'shared-site-files',
  configureServer(server) {
    SHARED_FILES.forEach(({ fileName, contentType }) => {
      server.middlewares.use(`/${fileName}`, (_request, response) => {
        response.setHeader('Content-Type', contentType);
        response.end(readSiteFile(fileName));
      });
    });
  },
  generateBundle() {
    SHARED_FILES.forEach(({ fileName }) => {
      this.emitFile({ type: 'asset', fileName, source: readSiteFile(fileName) });
    });
  },
  transformIndexHtml: {
    order: 'post',
    handler: () => [{ tag: 'script', attrs: { src: THEME_SCRIPT_PATH }, injectTo: 'head' }]
  }
});

export default defineConfig({
  plugins: [react(), sharedSiteFiles()],
  resolve: {
    // The components of the site that the admin imports resolve React from the site's folder:
    // one copy of React for both, since two copies would break the hooks
    dedupe: ['react', 'react-dom', 'react-router']
  },
  server: {
    port: DEV_SERVER_PORT,
    // Fails when the port is taken rather than moving to the next one, the port of another app
    strictPort: true,
    proxy: { [API_PATH]: LOCAL_API_ORIGIN }
  },
  css: {
    preprocessorOptions: { scss: { fatalDeprecations: FATAL_SASS_DEPRECATIONS } }
  },
  build: {
    outDir: BUILD_FOLDER,
    // Every asset is its own file, never a data: URL, which a Content Security Policy that only
    // allows the admin's own files refuses: Vite would inline the smallest font files
    assetsInlineLimit: 0
  },
  test: {
    environment: 'jsdom',
    // describe, it, expect and vi without an import, as the Jest globals were
    globals: true,
    // Creates jsdom once per worker and keeps each test file apart, as the tests of the site do
    pool: 'vmThreads',
    setupFiles: ['./src/test-utils/setup.js']
  }
});
