import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Set by the CI, which runs every test suite on runners of its own
const IS_CI = Boolean(process.env.CI);
// Test files that run at once outside the CI: the server of the agents shares its few threads
// between every session, while the CI keeps the default of Vitest
// (docs/decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)
const LOCAL_MAX_WORKERS = 2;

// The tests run in the Workers runtime, with the bindings of wrangler.jsonc, a local D1 that
// test/apply-migrations.js fills with the migrations and a local R2 bucket
export default defineConfig({
	plugins: [
		cloudflareTest(async () => ({
			wrangler: { configPath: './wrangler.jsonc' },
			miniflare: {
				bindings: { TEST_MIGRATIONS: await readD1Migrations('./migrations') }
			}
		}))
	],
	test: {
		// Undefined in the CI: the default of Vitest
		maxWorkers: IS_CI ? undefined : LOCAL_MAX_WORKERS,
		restoreMocks: true,
		setupFiles: ['./test/apply-migrations.js']
	}
});
