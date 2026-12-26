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
// Test files, which Vitest runs with its globals (describe, it, expect, vi)
const TEST_FILES = ['**/*.test.{js,jsx,mjs}'];
// The scripts and the configuration files, run by Node.js
const NODE_FILES = ['scripts/**/*.mjs', '*.config.mjs'];

// Presets that only apply to the React code of the app
const REACT_PRESETS = [
  eslintReact.configs.recommended,
  jsxA11y.configs.recommended,
  reactHooks.configs.flat.recommended
];

// The rules of @eslint-react that eslint-plugin-react-hooks also has: off, as on the site
const RULES_CHECKED_BY_REACT_HOOKS = turnOffRulesCheckedByReactHooks({
  eslintReactRuleNames: Object.keys(eslintReact.rules),
  reactHooksRuleNames: Object.keys(reactHooks.rules)
});

// The same presets and React rules as the site (docs/decisions/0008-eslint-flat-config.md,
// docs/decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)
export default [
  { ignores: ['build/'] },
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
      // An import cycle can leave a module undefined when a test runs it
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
  }
];
