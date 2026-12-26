import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Linter } from 'eslint';

import { APP_MESSAGES, CORE_SERVICE_MESSAGES, PROVIDER_MODULES } from './constants.mjs';
import { buildProviderConfigs, buildProviderRules } from './index.mjs';

const linter = new Linter();

const PROVIDERS = Object.keys(PROVIDER_MODULES);

// One module or more of each provider, sub-paths included
const MODULES_BY_PROVIDER = {
  hosting: ['cloudflare:workers', 'cloudflare:test', 'cloudflare', 'wrangler', '@cloudflare/x'],
  signIn: ['better-auth', 'better-auth/node', '@better-auth/core', '@octokit/rest', 'octokit'],
  emails: ['resend', 'resend/dist', '@resend/node'],
  robotCheck: ['turnstile', 'react-turnstile', '@marsidev/react-turnstile', 'turnstile-types/v0'],
};

// Modules whose name only looks like the one of a provider, files of ours first
const OTHER_MODULES = [
  './resend',
  './better-auth.js',
  '../../utils/turnstile',
  '../hooks/useTurnstile/index.js',
  'src/utils/turnstile',
  'better-authentic',
  'resender',
  'cloudflared',
  'node:crypto',
  'react',
  '',
];

/**
 * Lints a module.
 *
 * @param {object} params
 * @param {string} params.code - Source of the module.
 * @param {object[]} params.configs - Flat configurations.
 * @param {string} [params.filename] - Path of the module.
 * @returns {{ ruleId: string | null, message: string }[]} The reports, in order.
 */
const lint = ({ code, configs, filename = 'src/probe.js' }) =>
  linter.verify(code, configs, { filename }).map(({ ruleId, message }) => ({ ruleId, message }));

describe('buildProviderRules', () => {
  const configs = [{ rules: buildProviderRules({ messages: CORE_SERVICE_MESSAGES }) }];

  for (const provider of PROVIDERS) {
    for (const name of MODULES_BY_PROVIDER[provider]) {
      it(`refuses ${name}, and says what to use instead`, () => {
        const statements = {
          [`import '${name}';`]: 'no-restricted-imports',
          [`import { probe } from '${name}';`]: 'no-restricted-imports',
          [`export { probe } from '${name}';`]: 'no-restricted-imports',
          [`export * from '${name}';`]: 'no-restricted-imports',
          [`await import('${name}');`]: 'no-restricted-syntax',
        };

        for (const [code, expectedRule] of Object.entries(statements)) {
          const reports = lint({ code, configs });

          assert.deepEqual(reports.map(({ ruleId }) => ruleId), [expectedRule], code);
          assert.ok(reports[0].message.endsWith(CORE_SERVICE_MESSAGES[provider]), code);
        }
      });
    }
  }

  for (const name of OTHER_MODULES) {
    it(`accepts "${name}"`, () => {
      const code = `import '${name}'; await import('${name}');`;

      assert.deepEqual(lint({ code, configs }), []);
    });
  }

  it('accepts an import() whose module is only known at run time', () => {
    assert.deepEqual(lint({ code: 'export const load = (name) => import(name);', configs }), []);
  });

  it('accepts the modules of the allowed providers alone', () => {
    const rules = buildProviderRules({
      messages: CORE_SERVICE_MESSAGES,
      allowedProviders: ['signIn'],
    });
    const code = "import 'better-auth'; await import('better-auth/node'); import 'resend';";

    assert.deepEqual(
      lint({ code, configs: [{ rules }] }).map(({ message }) => message),
      [`'resend' import is restricted from being used by a pattern. ${CORE_SERVICE_MESSAGES.emails}`],
    );
  });

  it('refuses nothing when every provider is allowed', () => {
    const rules = buildProviderRules({
      messages: CORE_SERVICE_MESSAGES,
      allowedProviders: PROVIDERS,
    });
    const code = PROVIDERS.map((provider) => `import '${MODULES_BY_PROVIDER[provider][0]}';`);

    assert.deepEqual(lint({ code: code.join('\n'), configs: [{ rules }] }), []);
  });

  it('keeps the options of the rules that the files already have', () => {
    const baseRules = {
      'no-restricted-imports': [
        'error',
        { paths: ['react-dom/test-utils'], patterns: [{ regex: '^old-' }] },
      ],
      'no-restricted-syntax': ['error', { selector: 'DebuggerStatement', message: 'No pause.' }],
      'no-eval': 'error',
    };
    const rules = buildProviderRules({ messages: APP_MESSAGES, baseRules });
    const code = [
      "import 'react-dom/test-utils';",
      "import 'old-package';",
      "import 'resend';",
      'debugger;',
      "await import('resend');",
    ].join('\n');

    assert.deepEqual(Object.keys(rules), ['no-restricted-imports', 'no-restricted-syntax']);
    assert.deepEqual(
      lint({ code, configs: [{ rules }] }).map(({ ruleId }) => ruleId),
      [
        ...Array(3).fill('no-restricted-imports'),
        ...Array(2).fill('no-restricted-syntax'),
      ],
    );
  });
});

describe('buildProviderConfigs', () => {
  const configs = buildProviderConfigs({
    messages: CORE_SERVICE_MESSAGES,
    allowances: [
      { files: ['src/auth.js'], allowedProviders: ['signIn'] },
      { files: ['**/*.test.js'], allowedProviders: ['hosting'] },
    ],
  });
  const code = "import 'better-auth'; import 'cloudflare:workers';";

  /**
   * The modules refused in a file, among one of the sign-in and one of the host.
   *
   * @param {string} filename - Path of the file.
   * @returns {string[]} The start of each report, up to the name of the module.
   */
  const refusedModules = (filename) =>
    lint({ code, configs, filename }).map(({ message }) => message.split("'")[1]);

  it('refuses every provider in a file without an allowance', () => {
    assert.deepEqual(refusedModules('src/plugins.js'), ['better-auth', 'cloudflare:workers']);
  });

  it('allows a provider in the files of its allowance, by their path', () => {
    assert.deepEqual(refusedModules('src/auth.js'), ['cloudflare:workers']);
    assert.deepEqual(refusedModules('src/routes/auth.js'), ['better-auth', 'cloudflare:workers']);
    assert.deepEqual(refusedModules('src/routes/auth.test.js'), ['better-auth']);
  });

  it('refuses every provider everywhere without allowances', () => {
    const [everyFile, ...others] = buildProviderConfigs({ messages: APP_MESSAGES });

    assert.equal(everyFile.files, undefined);
    assert.deepEqual(others, []);
  });
});

describe('the messages', () => {
  for (const [name, messages] of Object.entries({ APP_MESSAGES, CORE_SERVICE_MESSAGES })) {
    it(`${name} says what to use instead of each provider`, () => {
      assert.deepEqual(Object.keys(messages).sort(), [...PROVIDERS].sort());
    });
  }
});
