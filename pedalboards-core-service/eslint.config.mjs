import js from '@eslint/js';
import { importX } from 'eslint-plugin-import-x';
import globals from 'globals';

import { CORE_SERVICE_MESSAGES, buildProviderConfigs } from '../tools/eslint-providers/index.mjs';

// The modules that only the Workers runtime knows, so that no resolver finds them on disk
const WORKERS_RUNTIME_MODULES = '^cloudflare:';

// The globals of the Workers runtime that the web workers lack, such as the rewriter of the board
// pages (decision 0018)
const WORKERS_RUNTIME_GLOBALS = { HTMLRewriter: 'readonly' };

// The files that may import the modules of an outside provider: its adapter, or a leak that the
// decision of the provider lists (0005 for the host, 0017 for the sign-in)
const PROVIDER_ALLOWANCES = [
	{
		allowedProviders: ['signIn'],
		files: ['src/auth.js', 'src/routes/auth.js', 'src/routes/me.js', 'src/session.js']
	},
	{
		allowedProviders: ['hosting'],
		files: ['src/index.js', 'src/local.js', 'vitest.config.js', '**/*.test.js', 'test/**/*.js']
	}
];

// The same presets as the frontend, without React (docs/decisions/0008-eslint-flat-config.md)
export default [
	{ ignores: ['dist/', '.wrangler/'] },
	js.configs.recommended,
	importX.flatConfigs.recommended,
	...buildProviderConfigs({ messages: CORE_SERVICE_MESSAGES, allowances: PROVIDER_ALLOWANCES }),
	{
		rules: {
			// Deprecated by ESLint, but the only rule of its core that keeps the tabs of this package
			indent: ['error', 'tab', { SwitchCase: 1 }],
			'import-x/no-cycle': 'error',
			'import-x/no-unresolved': ['error', { ignore: [WORKERS_RUNTIME_MODULES] }]
		}
	},
	{
		files: ['src/**/*.js', 'test/**/*.js'],
		languageOptions: { globals: { ...globals.worker, ...WORKERS_RUNTIME_GLOBALS } }
	},
	{
		files: ['**/*.test.js'],
		languageOptions: { globals: globals.vitest }
	},
	{
		files: ['scripts/**/*.js', '*.config.js'],
		languageOptions: { globals: globals.node }
	}
];
