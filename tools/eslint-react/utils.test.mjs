import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { REMOVED_API_MESSAGE, REMOVED_REACT_APIS } from './constants.mjs';
import {
  buildRemovedApiImports,
  buildRemovedApiProperties,
  readPropName,
  turnOffRulesCheckedByReactHooks,
} from './utils.mjs';

describe('readPropName', () => {
  it('reads the name of a plain prop', () => {
    assert.equal(readPropName({ type: 'JSXIdentifier', name: 'className' }), 'className');
    assert.equal(readPropName({ type: 'JSXIdentifier', name: 'aria-label' }), 'aria-label');
  });

  it('reads a namespaced prop with its namespace', () => {
    const attributeName = {
      type: 'JSXNamespacedName',
      namespace: { type: 'JSXIdentifier', name: 'xlink' },
      name: { type: 'JSXIdentifier', name: 'href' },
    };

    assert.equal(readPropName(attributeName), 'xlink:href');
  });
});

describe('turnOffRulesCheckedByReactHooks', () => {
  it('turns off the rules of @eslint-react that eslint-plugin-react-hooks also has', () => {
    assert.deepEqual(
      turnOffRulesCheckedByReactHooks({
        eslintReactRuleNames: ['rules-of-hooks', 'no-missing-key', 'exhaustive-deps'],
        reactHooksRuleNames: ['exhaustive-deps', 'rules-of-hooks', 'config'],
      }),
      { '@eslint-react/rules-of-hooks': 'off', '@eslint-react/exhaustive-deps': 'off' },
    );
  });

  it('turns off nothing when no rule is shared', () => {
    assert.deepEqual(
      turnOffRulesCheckedByReactHooks({
        eslintReactRuleNames: ['no-missing-key'],
        reactHooksRuleNames: ['rules-of-hooks'],
      }),
      {},
    );
  });

  it('compares whole names, with their case', () => {
    assert.deepEqual(
      turnOffRulesCheckedByReactHooks({
        eslintReactRuleNames: ['x-rules-of-hooks', 'Rules-Of-Hooks'],
        reactHooksRuleNames: ['rules-of-hooks'],
      }),
      {},
    );
  });

  it('turns off nothing when a list is empty or missing', () => {
    assert.deepEqual(turnOffRulesCheckedByReactHooks({ eslintReactRuleNames: ['refs'] }), {});
    assert.deepEqual(turnOffRulesCheckedByReactHooks({ reactHooksRuleNames: ['refs'] }), {});
    assert.deepEqual(
      turnOffRulesCheckedByReactHooks({ eslintReactRuleNames: [], reactHooksRuleNames: [] }),
      {},
    );
    assert.deepEqual(turnOffRulesCheckedByReactHooks(), {});
  });
});

describe('buildRemovedApiImports', () => {
  it('forbids each removed API by name, one path per module', () => {
    assert.deepEqual(
      buildRemovedApiImports([
        { module: 'react-dom', objectName: 'ReactDOM', names: ['unmountComponentAtNode'] },
        { module: 'react', objectName: 'React', names: ['createClass', 'PropTypes'] },
      ]),
      [
        {
          name: 'react-dom',
          importNames: ['unmountComponentAtNode'],
          message: REMOVED_API_MESSAGE,
        },
        { name: 'react', importNames: ['createClass', 'PropTypes'], message: REMOVED_API_MESSAGE },
      ],
    );
  });

  it('covers every module of the removed APIs', () => {
    const modules = buildRemovedApiImports(REMOVED_REACT_APIS).map(({ name }) => name);

    assert.deepEqual(modules, ['react', 'react-dom', 'react-dom/server']);
  });

  it('forbids nothing without removed APIs', () => {
    assert.deepEqual(buildRemovedApiImports([]), []);
    assert.deepEqual(buildRemovedApiImports(), []);
  });
});

describe('buildRemovedApiProperties', () => {
  it('forbids each removed API on the default import of its module', () => {
    assert.deepEqual(
      buildRemovedApiProperties([
        { module: 'react', objectName: 'React', names: ['createClass', 'DOM'] },
        { module: 'react-dom/server', objectName: 'ReactDOMServer', names: ['renderToNodeStream'] },
      ]),
      [
        { object: 'React', property: 'createClass', message: REMOVED_API_MESSAGE },
        { object: 'React', property: 'DOM', message: REMOVED_API_MESSAGE },
        { object: 'ReactDOMServer', property: 'renderToNodeStream', message: REMOVED_API_MESSAGE },
      ],
    );
  });

  it('gives one option per removed API', () => {
    const apiCount = REMOVED_REACT_APIS.reduce((count, { names }) => count + names.length, 0);

    assert.equal(buildRemovedApiProperties(REMOVED_REACT_APIS).length, apiCount);
  });

  it('forbids nothing for a module without names or without removed APIs', () => {
    const moduleWithoutNames = { module: 'react', objectName: 'React', names: [] };

    assert.deepEqual(buildRemovedApiProperties([moduleWithoutNames]), []);
    assert.deepEqual(buildRemovedApiProperties([]), []);
    assert.deepEqual(buildRemovedApiProperties(), []);
  });
});
