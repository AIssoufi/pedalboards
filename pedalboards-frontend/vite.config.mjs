import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { deprecations } from 'sass';

// Port of the development server, the one the README and the root `start` script give the frontend
const DEV_SERVER_PORT = 3001;
// Local API, `pnpm start:local` of the core service: the dev server sends it the requests of /api
// that the site makes on its own origin, as it does with the sign-in routes in production
const LOCAL_API_ORIGIN = 'http://localhost:8080';
// Folder of the production build, the output folder that Cloudflare Pages publishes
const BUILD_FOLDER = 'build';
// Report of the size of each module in the bundle, written by `pnpm report:bundle` outside the
// build folder, so that it is never published
const BUNDLE_REPORT_FILE = 'bundle-report.html';
// Set by `pnpm report:bundle`: a plain `pnpm build` writes no report
const IS_BUNDLE_REPORT = process.env.BUNDLE_REPORT === 'true';
// Status of a deprecation that the installed Sass reports, rather than a future or obsolete one
const ACTIVE_DEPRECATION_STATUS = 'active';
// Every deprecation that Sass reports fails the build and the dev server rather than printing a
// warning, which would hide the next ones (PEDAL-55). An update of Sass that deprecates a feature
// of the styles thus fails in its own pull request
const FATAL_SASS_DEPRECATIONS = Object.values(deprecations)
  .filter(({ status }) => status === ACTIVE_DEPRECATION_STATUS)
  .map(({ id }) => id);
// Set by the CI, which runs every test suite on runners of its own
const IS_CI = Boolean(process.env.CI);
// Test files that run at once outside the CI: the server of the agents shares its few threads
// between every session, while the CI keeps the default of Vitest
// (docs/decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)
const LOCAL_MAX_WORKERS = 2;
// Heap of a worker of the vmThreads pool past which Vitest replaces it, between two test files:
// the pool keeps the modules of every file that a worker ran, and its default limit, the memory
// of the machine divided by the workers, let the tests of the site reach 2.3 GB on the server.
// 512 MB brought them to 1.4 GB in the same time, while 256 MB slowed them down (decision 0022)
const VM_MEMORY_LIMIT = '512MB';

export default defineConfig({
  plugins: [
    react(),
    // Last, so that it measures the minified scripts through their source maps. It gives no gzip
    // size in that mode, and the sizes it gives without it are those before minification
    IS_BUNDLE_REPORT && visualizer({ filename: BUNDLE_REPORT_FILE, sourcemap: true })
  ],
  server: {
    port: DEV_SERVER_PORT,
    // Fails when the port is taken rather than moving to the next one, the port of the CMS
    strictPort: true,
    proxy: { '/api': LOCAL_API_ORIGIN }
  },
  css: {
    preprocessorOptions: { scss: { fatalDeprecations: FATAL_SASS_DEPRECATIONS } }
  },
  build: {
    outDir: BUILD_FOLDER,
    // The report reads the size of each module in the source maps of the minified scripts, which
    // keep no comment pointing to them, as the scripts that visitors download
    sourcemap: IS_BUNDLE_REPORT && 'hidden',
    // Every asset is its own file, never a data: URL, which the Content Security Policy of
    // public/_headers refuses: Vite would inline the smallest font files in the stylesheet
    assetsInlineLimit: 0
  },
  test: {
    environment: 'jsdom',
    // describe, it, expect and vi without an import, as the Jest globals were
    globals: true,
    // Creates jsdom once per worker and keeps each test file apart: the default pool, creating it
    // once per file, made the tests three times slower, and six times on the server in 2026-12
    pool: 'vmThreads',
    vmMemoryLimit: VM_MEMORY_LIMIT,
    // Undefined in the CI: the default of Vitest
    maxWorkers: IS_CI ? undefined : LOCAL_MAX_WORKERS,
    setupFiles: ['./src/test-utils/setup.js']
  }
});
