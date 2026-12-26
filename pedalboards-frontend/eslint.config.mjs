import eslintReact from '@eslint-react/eslint-plugin';
import js from '@eslint/js';
import { importX } from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

import {
  APP_MESSAGES,
  buildProviderConfigs,
  buildProviderRules
} from '../tools/eslint-providers/index.mjs';
import {
  PLUGIN_NAME,
  REACT_RULES,
  localReactPlugin,
  turnOffRulesCheckedByReactHooks
} from '../tools/eslint-react/index.mjs';

// Files of the app, run in the browser
const APP_FILES = ['src/**/*.{js,jsx}'];
// Classic scripts that Vite copies from public/ without bundling them, run in the browser
const PUBLIC_SCRIPT_FILES = ['public/**/*.js'];
// Test files, which Vitest runs with its globals (describe, it, expect, vi)
const TEST_FILES = ['**/*.test.{js,jsx,mjs}'];
// Scripts and configuration files, run by Node.js
const NODE_FILES = ['scripts/**/*.mjs', '*.config.mjs'];
// Smoke test, run by Playwright in Node.js, which sends some of its functions to the browser
const SMOKE_FILES = ['smoke/**/*.mjs'];

// Presets that only apply to the React code of the app
const REACT_PRESETS = [
  eslintReact.configs.recommended,
  jsxA11y.configs.recommended,
  reactHooks.configs.flat.recommended
];

// The rules of @eslint-react that eslint-plugin-react-hooks, the plugin of the React team, also
// has: off, so that a problem of the hooks is reported once
const RULES_CHECKED_BY_REACT_HOOKS = turnOffRulesCheckedByReactHooks({
  eslintReactRuleNames: Object.keys(eslintReact.rules),
  reactHooksRuleNames: Object.keys(reactHooks.rules)
});

// The recommended presets of ESLint and of its React, hooks, accessibility and import plugins, in
// place of airbnb, which has no flat config (docs/decisions/0008-eslint-flat-config.md), with the
// rules that keep each check of eslint-plugin-react since ESLint 10
// (docs/decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)
export default [
  { ignores: ['build/', '.wrangler/'] },
  js.configs.recommended,
  importX.flatConfigs.recommended,
  ...buildProviderConfigs({ messages: APP_MESSAGES }),
  ...REACT_PRESETS.map(preset => ({ ...preset, files: APP_FILES })),
  {
    files: APP_FILES,
    languageOptions: { globals: globals.browser },
    plugins: { [PLUGIN_NAME]: localReactPlugin },
    settings: {
      'import-x/resolver': { node: { extensions: ['.js', '.jsx'] } }
    },
    rules: {
      ...RULES_CHECKED_BY_REACT_HOOKS,
      ...REACT_RULES,
      // The two rules of the providers again, with the options that the React rules give them
      ...buildProviderRules({ messages: APP_MESSAGES, baseRules: REACT_RULES }),
      // An import cycle already broke a test suite, whose module was still undefined when it ran
      'import-x/no-cycle': 'error'
    }
  },
  {
    files: TEST_FILES,
    languageOptions: { globals: globals.vitest }
  },
  {
    files: NODE_FILES,
    languageOptions: { globals: globals.node }
  },
  {
    files: SMOKE_FILES,
    languageOptions: { globals: { ...globals.node, ...globals.browser } }
  },
  {
    files: PUBLIC_SCRIPT_FILES,
    languageOptions: { sourceType: 'script', globals: globals.browser }
  }
];
