import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Linter } from 'eslint';

import { ESLINT_REACT_PREFIX, RAISED_ESLINT_REACT_RULES } from './constants.mjs';
import { LOCAL_REACT_RULES, PLUGIN_NAME, REACT_RULES, localReactPlugin } from './index.mjs';

const linter = new Linter();

// The local rules on a JSX module, without @eslint-react, which only the apps install
const CONFIG = [
  {
    files: ['**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { [PLUGIN_NAME]: localReactPlugin },
    rules: LOCAL_REACT_RULES,
  },
];

/**
 * Lints a JSX module with the local rules.
 *
 * @param {string} code - Source of the module.
 * @returns {(string | null)[]} The rule of each report, in order, `null` for a parsing error.
 */
const reportedRules = (code) =>
  linter.verify(code, CONFIG, { filename: 'probe.jsx' }).map(({ ruleId }) => ruleId);

describe('LOCAL_REACT_RULES', () => {
  it('report nothing in the React code that the apps write', () => {
    const code = [
      "import { createRoot } from 'react-dom/client';",
      "import { memo, useRef } from 'react';",
      'const Card = memo(({ title }) => {',
      '  const cardRef = useRef(null);',
      '  return <p ref={cardRef} className="card" title={title}>Don&apos;t {"\'"} ’ &quot;</p>;',
      '});',
      'export class Boundary extends Component { render() { return <Card {...this.props} />; } }',
      "createRoot(document.body).render(<Card title=\"a\" ref={null} />);",
    ].join('\n');

    assert.deepEqual(reportedRules(code), []);
  });

  it('report the APIs that React 19 removed, imported by name or read on their module', () => {
    const code = [
      "import { createClass, PropTypes } from 'react';",
      "import { unmountComponentAtNode } from 'react-dom';",
      "import { renderToNodeStream } from 'react-dom/server';",
      'React.createClass({});',
      'ReactDOM.unmountComponentAtNode(node);',
      'ReactDOMServer.renderToNodeStream(element);',
    ].join('\n');

    assert.deepEqual(reportedRules(code), [
      'no-restricted-imports',
      'no-restricted-imports',
      'no-restricted-imports',
      'no-restricted-imports',
      'no-restricted-properties',
      'no-restricted-properties',
      'no-restricted-properties',
    ]);
  });

  it('allow the APIs of React 19 with the same modules', () => {
    const code = [
      "import { renderToString } from 'react-dom/server';",
      "import { createPortal, flushSync } from 'react-dom';",
      'ReactDOMServer.renderToString(element);',
      'ReactDOM.createPortal(element, node);',
    ].join('\n');

    assert.deepEqual(reportedRules(code), []);
  });

  it('report string refs, in an attribute, in braces or through this.refs', () => {
    assert.deepEqual(reportedRules('<div ref="box" />;'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('<div ref={"box"} />;'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules("<div ref={'box'} />;"), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('this.refs.box.focus();'), ['no-restricted-syntax']);
  });

  it('allow a ref of useRef, a callback, null and a template literal', () => {
    assert.deepEqual(reportedRules('<div ref={boxRef} />;'), []);
    assert.deepEqual(reportedRules('<div ref={(element) => element} />;'), []);
    assert.deepEqual(reportedRules('<div ref={null} />;'), []);
    // react/no-string-refs left template literals alone by default
    assert.deepEqual(reportedRules('<div ref={`box`} />;'), []);
  });

  it('report isMounted and transferPropsTo on a component', () => {
    assert.deepEqual(reportedRules('if (this.isMounted()) save();'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('this.transferPropsTo(<div />);'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('if (other.isMounted()) save();'), []);
  });

  it('report a straight quote in a JSX text, not an entity, a typographic quote or braces', () => {
    assert.deepEqual(reportedRules("<p>Don't</p>;"), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('<p>Say "hi"</p>;'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('<p>Don&apos;t &#39; &quot;hi&quot; ’</p>;'), []);
    assert.deepEqual(reportedRules('<p title="a">{"\'"}</p>;'), []);
  });

  it('leave a > or a } in a JSX text to the parser', () => {
    assert.deepEqual(reportedRules('<p>a > b</p>;'), [null]);
    assert.deepEqual(reportedRules('<p>a } b</p>;'), [null]);
    assert.deepEqual(reportedRules('<p>a &gt; b {"}"}</p>;'), []);
  });

  it('report a render method without a return statement', () => {
    assert.deepEqual(reportedRules('class A { render() { <div />; } }'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('class A { render() {} }'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('class A { render() { return <div />; } }'), []);
    assert.deepEqual(reportedRules('class A { draw() {} }'), []);
  });

  it('report an anonymous function or class exported by default', () => {
    assert.deepEqual(reportedRules('export default () => <div />;'), ['no-restricted-syntax']);
    assert.deepEqual(reportedRules('export default ({ a }) => <p>{a}</p>;'), [
      'no-restricted-syntax',
    ]);
    assert.deepEqual(reportedRules('export default function () { return <div />; }'), [
      'no-restricted-syntax',
    ]);
    assert.deepEqual(reportedRules('export default (function () { return <div />; });'), [
      'no-restricted-syntax',
    ]);
    assert.deepEqual(reportedRules('export default class extends Component {}'), [
      'no-restricted-syntax',
    ]);
  });

  it('allow a named component, a call and a value exported by default', () => {
    assert.deepEqual(reportedRules('const Card = () => <div />;\nexport default Card;'), []);
    assert.deepEqual(reportedRules('export default function Card() { return <div />; }'), []);
    assert.deepEqual(reportedRules('export default class Boundary extends Component {}'), []);
    assert.deepEqual(reportedRules('export default memo(Card);'), []);
    assert.deepEqual(reportedRules("export default { title: 'a' };"), []);
  });

  it('report a prop given twice', () => {
    assert.deepEqual(reportedRules('<div id="a" id="b" />;'), [
      `${PLUGIN_NAME}/jsx-no-duplicate-props`,
    ]);
  });
});

describe('REACT_RULES', () => {
  it('hold the local rules and the raised rules of @eslint-react, as errors', () => {
    assert.deepEqual(REACT_RULES, { ...RAISED_ESLINT_REACT_RULES, ...LOCAL_REACT_RULES });

    for (const [name, setting] of Object.entries(RAISED_ESLINT_REACT_RULES)) {
      assert.ok(name.startsWith(ESLINT_REACT_PREFIX), name);
      assert.equal(setting, 'error', name);
    }
  });
});
