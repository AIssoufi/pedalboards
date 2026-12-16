// The React lint rules that the site and the admin share since ESLint 10, which their
// eslint.config.mjs import (docs/decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)

import {
  PLUGIN_NAME,
  RAISED_ESLINT_REACT_RULES,
  REMOVED_REACT_APIS,
  RESTRICTED_REACT_SYNTAX,
} from './constants.mjs';
import { jsxNoDuplicateProps } from './jsx-no-duplicate-props.mjs';
import { buildRemovedApiImports, buildRemovedApiProperties } from './utils.mjs';

export { PLUGIN_NAME } from './constants.mjs';
export { turnOffRulesCheckedByReactHooks } from './utils.mjs';

/** The plugin of the local rules, which a configuration registers under {@link PLUGIN_NAME}. */
export const localReactPlugin = {
  meta: { name: 'eslint-plugin-pedalboards' },
  rules: { 'jsx-no-duplicate-props': jsxNoDuplicateProps },
};

/**
 * The rules of the ESLint core and the local rules that check what eslint-plugin-react reported and
 * no rule of @eslint-react checks in JavaScript: an anonymous component exported by default, the
 * APIs that React 19 removed, string refs, `isMounted`, quotes in a JSX text, a render without
 * return and a prop given twice.
 */
export const LOCAL_REACT_RULES = {
  'no-restricted-imports': ['error', { paths: buildRemovedApiImports(REMOVED_REACT_APIS) }],
  'no-restricted-properties': ['error', ...buildRemovedApiProperties(REMOVED_REACT_APIS)],
  'no-restricted-syntax': ['error', ...RESTRICTED_REACT_SYNTAX],
  [`${PLUGIN_NAME}/jsx-no-duplicate-props`]: 'error',
};

/**
 * Every rule that replaces one of the recommended preset of eslint-plugin-react, for the React
 * files of an app, besides the recommended preset of @eslint-react: needs the local plugin
 * registered under {@link PLUGIN_NAME}.
 */
export const REACT_RULES = { ...RAISED_ESLINT_REACT_RULES, ...LOCAL_REACT_RULES };
