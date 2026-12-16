import { RuleTester } from 'eslint';
import { describe, it } from 'node:test';

import { jsxNoDuplicateProps } from './jsx-no-duplicate-props.mjs';

// RuleTester runs its cases as tests of node:test
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

/**
 * Expects one report per name, in that order.
 *
 * @param {...string} names - The props given twice.
 * @returns {{ messageId: string, data: { name: string } }[]} The expected errors.
 */
const duplicatesOf = (...names) =>
  names.map((name) => ({ messageId: 'duplicateProp', data: { name } }));

ruleTester.run('jsx-no-duplicate-props', jsxNoDuplicateProps, {
  valid: [
    '<div />;',
    '<div className="a" id="b" />;',
    '<Card title="a" subtitle="b" />;',
    // The case tells two props apart, as react/jsx-no-duplicate-props did by default
    '<div onClick={a} onclick={b} />;',
    '<svg xlink:href="#a" href="#b" />;',
    // A spread may hold the same prop: only the runtime knows
    '<div {...props} className="a" />;',
    '<div className="a" {...props} />;',
    '<div><span className="a" /><span className="a" /></div>;',
  ],
  invalid: [
    { code: '<div className="a" className="b" />;', errors: duplicatesOf('className') },
    { code: '<Card title="a" title="b" />;', errors: duplicatesOf('title') },
    { code: '<div hidden hidden />;', errors: duplicatesOf('hidden') },
    { code: '<div id="a" id="b" id="c" />;', errors: duplicatesOf('id', 'id') },
    {
      code: '<div id="a" className="b" id="c" className="d" />;',
      errors: duplicatesOf('id', 'className'),
    },
    { code: '<svg xlink:href="#a" xlink:href="#b" />;', errors: duplicatesOf('xlink:href') },
    // A spread between them does not tell which one wins
    { code: '<div className="a" {...props} className="b" />;', errors: duplicatesOf('className') },
    { code: '<div><span id="a" id="b" /></div>;', errors: duplicatesOf('id') },
  ],
});
