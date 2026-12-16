// Pure helpers of the React lint rules: the rules of @eslint-react that eslint-plugin-react-hooks
// already checks, the options of the core rules that report the APIs React 19 removed, and the
// name of a JSX prop

import { ESLINT_REACT_PREFIX, REMOVED_API_MESSAGE } from './constants.mjs';

/**
 * @typedef {Object} JsxAttributeName
 * @property {string} type - `JSXIdentifier`, or `JSXNamespacedName` for a name such as
 *   `xlink:href`.
 * @property {string | { name: string }} name - The name of a `JSXIdentifier`, or the identifier
 *   after the colon of a `JSXNamespacedName`.
 * @property {{ name: string }} [namespace] - The identifier before the colon of a
 *   `JSXNamespacedName`.
 */

/**
 * Reads the name of a JSX attribute, with its namespace when it has one.
 *
 * @param {JsxAttributeName} attributeName - The `name` node of a JSX attribute.
 * @returns {string} The name of the prop, as JSX writes it.
 * @example
 * readPropName({ type: 'JSXIdentifier', name: 'className' }); // 'className'
 */
export const readPropName = (attributeName) => {
  const isNamespaced = attributeName.type === 'JSXNamespacedName';

  return isNamespaced
    ? `${attributeName.namespace.name}:${attributeName.name.name}`
    : attributeName.name;
};

/**
 * @typedef {Object} RulesCheckedTwiceParams
 * @property {string[]} [eslintReactRuleNames] - Names of the rules of @eslint-react, without
 *   their prefix, such as `rules-of-hooks`.
 * @property {string[]} [reactHooksRuleNames] - Names of the rules of eslint-plugin-react-hooks.
 */

/**
 * Turns off the rules of @eslint-react that port a rule of eslint-plugin-react-hooks, such as
 * `rules-of-hooks`: the plugin of the React team keeps checking the hooks, so a problem is
 * reported once.
 *
 * @param {RulesCheckedTwiceParams} params - The rule names of both plugins.
 * @returns {Record<string, 'off'>} The rules to turn off, by their prefixed name.
 * @example
 * turnOffRulesCheckedByReactHooks({
 *   eslintReactRuleNames: ['rules-of-hooks', 'no-missing-key'],
 *   reactHooksRuleNames: ['rules-of-hooks', 'exhaustive-deps'],
 * }); // { '@eslint-react/rules-of-hooks': 'off' }
 */
export const turnOffRulesCheckedByReactHooks = ({
  eslintReactRuleNames = [],
  reactHooksRuleNames = [],
} = {}) => {
  const hooksRuleNames = new Set(reactHooksRuleNames);
  const isCheckedByReactHooks = (name) => hooksRuleNames.has(name);

  return Object.fromEntries(
    eslintReactRuleNames
      .filter(isCheckedByReactHooks)
      .map((name) => [`${ESLINT_REACT_PREFIX}${name}`, 'off']),
  );
};

/**
 * Builds the `paths` option of `no-restricted-imports` that forbids importing a removed API by
 * name, such as `import { unmountComponentAtNode } from 'react-dom'`.
 *
 * @param {import('./constants.mjs').RemovedReactApis[]} [removedApis] - The removed APIs, by
 *   module.
 * @returns {{ name: string, importNames: string[], message: string }[]} One path per module.
 */
export const buildRemovedApiImports = (removedApis = []) =>
  removedApis.map(({ module, names }) => ({
    name: module,
    importNames: names,
    message: REMOVED_API_MESSAGE,
  }));

/**
 * Builds the options of `no-restricted-properties` that forbid reading a removed API on the
 * default import of its module, such as `ReactDOM.unmountComponentAtNode`.
 *
 * @param {import('./constants.mjs').RemovedReactApis[]} [removedApis] - The removed APIs, by
 *   module.
 * @returns {{ object: string, property: string, message: string }[]} One option per API.
 */
export const buildRemovedApiProperties = (removedApis = []) =>
  removedApis.flatMap(({ objectName, names }) =>
    names.map((property) => ({ object: objectName, property, message: REMOVED_API_MESSAGE })),
  );
