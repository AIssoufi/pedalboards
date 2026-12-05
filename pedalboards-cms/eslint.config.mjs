import js from '@eslint/js';
import { importX } from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Files of the app, run in the browser
const APP_FILES = ['src/**/*.{js,jsx}'];
// Test files, which Vitest runs with its globals (describe, it, expect, vi)
const TEST_FILES = ['**/*.test.{js,jsx,mjs}'];
// The scripts and the configuration files, run by Node.js
const NODE_FILES = ['scripts/**/*.mjs', '*.config.mjs'];

// Presets that only apply to the React code of the app
const REACT_PRESETS = [
  react.configs.flat.recommended,
  // React 19 needs no React import for JSX
  react.configs.flat['jsx-runtime'],
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended
];

// The same presets as the site (docs/decisions/0008-eslint-flat-config.md)
export default [
  { ignores: ['build/'] },
  js.configs.recommended,
  importX.flatConfigs.recommended,
  ...REACT_PRESETS.map(preset => ({ ...preset, files: APP_FILES })),
  {
    files: APP_FILES,
    languageOptions: { globals: globals.browser },
    settings: {
      react: { version: 'detect' },
      'import-x/resolver': { node: { extensions: ['.js', '.jsx'] } }
    },
    rules: {
      // An import cycle can leave a module undefined when a test runs it
      'import-x/no-cycle': 'error',
      // The props are typed with JSDoc typedefs, as on the site (decision 0009)
      'react/prop-types': 'off'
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
