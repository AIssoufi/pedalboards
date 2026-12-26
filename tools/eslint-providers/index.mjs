import { PROVIDER_MODULES } from './constants.mjs';

export { APP_MESSAGES, CORE_SERVICE_MESSAGES } from './constants.mjs';

/**
 * @typedef {keyof typeof PROVIDER_MODULES} Provider
 * @typedef {Record<string, unknown[]>} Rules
 */

/**
 * The rules that refuse the modules of the outside providers, imported, re-exported or loaded with
 * `import()`. A configuration that sets one of the two rules again for the same files replaces it,
 * so the options that these files already have go through `baseRules`.
 *
 * @param {object} params
 * @param {Record<Provider, string>} params.messages - What to use instead, by provider.
 * @param {Provider[]} [params.allowedProviders] - Providers whose modules the files may import.
 * @param {Rules} [params.baseRules] - Rules of the same files, whose options are kept.
 * @returns {Rules} The two rules, without the others of `baseRules`.
 */
export const buildProviderRules = ({ messages, allowedProviders = [], baseRules = {} }) => {
  const refusedModules = Object.entries(PROVIDER_MODULES)
    .filter(([provider]) => !allowedProviders.includes(provider))
    .map(([provider, modules]) => ({ regex: modules.source, message: messages[provider] }));
  const [, importOptions = {}] = baseRules['no-restricted-imports'] ?? [];
  const [, ...syntaxOptions] = baseRules['no-restricted-syntax'] ?? [];

  return {
    'no-restricted-imports': [
      'error',
      {
        ...importOptions,
        patterns: [
          ...(importOptions.patterns ?? []),
          ...refusedModules.map((refused) => ({ ...refused, caseSensitive: true })),
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      ...syntaxOptions,
      ...refusedModules.map(({ regex, message }) => ({
        selector: `ImportExpression[source.value=/${regex}/]`,
        message,
      })),
    ],
  };
};

/**
 * The configurations that refuse the modules of the providers in every file of a package, then
 * allow some of them file by file. A file belongs to one allowance: the last one replaces the
 * others.
 *
 * @param {object} params
 * @param {Record<Provider, string>} params.messages - What to use instead, by provider.
 * @param {{ files: string[], allowedProviders: Provider[] }[]} [params.allowances] - The files
 *   that may import the modules of some providers.
 * @returns {{ files?: string[], rules: Rules }[]} The configurations, in the order to keep.
 */
export const buildProviderConfigs = ({ messages, allowances = [] }) => [
  { rules: buildProviderRules({ messages }) },
  ...allowances.map(({ files, allowedProviders }) => ({
    files,
    rules: buildProviderRules({ messages, allowedProviders }),
  })),
];
