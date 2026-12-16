// Constants of the React lint rules that the site and the admin share since ESLint 10
// (docs/decisions/0023-lint-react-with-eslint-react-on-eslint-10.md): the rules of @eslint-react
// raised to errors, and what eslint-plugin-react reported that no rule of @eslint-react checks in
// JavaScript

/** Name under which the configurations of the apps register the plugin of the local rules. */
export const PLUGIN_NAME = 'pedalboards';

/** Prefix of the rules of @eslint-react in a configuration. */
export const ESLINT_REACT_PREFIX = '@eslint-react/';

/**
 * The rules of @eslint-react that replace a rule of the recommended preset of eslint-plugin-react,
 * which linted the apps until ESLint 10, but that the recommended preset of @eslint-react leaves
 * out or only warns about: errors, as before. Each comment names the rule it replaces.
 */
export const RAISED_ESLINT_REACT_RULES = {
  // react/display-name
  '@eslint-react/no-missing-component-display-name': 'error',
  // react/jsx-no-comment-textnodes
  '@eslint-react/jsx-no-comment-textnodes': 'error',
  // react/jsx-no-target-blank
  '@eslint-react/dom-no-unsafe-target-blank': 'error',
  // react/no-children-prop
  '@eslint-react/jsx-no-children-prop': 'error',
  // react/no-unknown-property
  '@eslint-react/dom-no-unknown-property': 'error',
};

/**
 * @typedef {Object} RemovedReactApis
 * @property {string} module - Module that exported the APIs, such as `react-dom`.
 * @property {string} objectName - Name that react/no-deprecated gave the default import of that
 *   module, such as `ReactDOM` in `ReactDOM.render`.
 * @property {string[]} names - The APIs of the module that React 19 no longer has.
 */

/**
 * The APIs that react/no-deprecated reported and that no rule of @eslint-react checks, by module.
 * None of them is left in React 19; `render`, `hydrate` and `findDOMNode` of `react-dom` and the
 * legacy lifecycle methods are checked by rules of @eslint-react.
 *
 * @type {RemovedReactApis[]}
 */
export const REMOVED_REACT_APIS = [
  {
    module: 'react',
    objectName: 'React',
    names: [
      'DOM',
      'PropTypes',
      'addons',
      'createClass',
      'findDOMNode',
      'isValidClass',
      'isValidComponent',
      'render',
      'renderComponent',
      'renderComponentToStaticMarkup',
      'renderComponentToString',
      'renderToStaticMarkup',
      'renderToString',
      'unmountComponentAtNode',
    ],
  },
  { module: 'react-dom', objectName: 'ReactDOM', names: ['unmountComponentAtNode'] },
  { module: 'react-dom/server', objectName: 'ReactDOMServer', names: ['renderToNodeStream'] },
];

/** Address of the guide that lists the APIs removed by React 19 and what replaces them. */
export const REACT_19_UPGRADE_GUIDE_URL =
  'https://react.dev/blog/2024/04/25/react-19-upgrade-guide';

/** Message of an API of {@link REMOVED_REACT_APIS}. */
export const REMOVED_API_MESSAGE =
  'React 19 no longer has this API (formerly react/no-deprecated): see ' +
  `${REACT_19_UPGRADE_GUIDE_URL}.`;

/** Message of a string ref, which React 19 no longer supports. */
const STRING_REF_MESSAGE =
  'React 19 has no string refs: pass a ref of useRef or a callback ' +
  '(formerly react/no-string-refs).';

/**
 * The syntax that eslint-plugin-react reported and that no rule of @eslint-react checks, as the
 * options of `no-restricted-syntax`. A `>` or a `}` in a JSX text, which
 * react/no-unescaped-entities reported too, is already a parsing error.
 *
 * @type {{ selector: string, message: string }[]}
 */
export const RESTRICTED_REACT_SYNTAX = [
  {
    // @eslint-react/no-missing-component-display-name checks the components of memo and forwardRef
    selector:
      'ExportDefaultDeclaration > :matches(ArrowFunctionExpression, FunctionExpression, ' +
      'FunctionDeclaration:not([id]), ClassDeclaration:not([id]))',
    message:
      'Name what a module exports by default, so that React DevTools and the errors name the ' +
      'component (formerly react/display-name).',
  },
  {
    // The raw text, since the parser turns an entity such as &apos; into its character
    selector: `JSXText[raw=/["']/]`,
    message:
      'Write a quote of a JSX text as an entity, such as &apos; or &quot;, or in braces ' +
      '(formerly react/no-unescaped-entities).',
  },
  { selector: `JSXAttribute[name.name='ref'] > Literal`, message: STRING_REF_MESSAGE },
  {
    selector: `JSXAttribute[name.name='ref'] > JSXExpressionContainer > Literal[raw=/^["']/]`,
    message: STRING_REF_MESSAGE,
  },
  {
    selector: `MemberExpression[object.type='ThisExpression'][property.name='refs']`,
    message: STRING_REF_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.object.type='ThisExpression'][callee.property.name='isMounted']",
    message:
      'isMounted hides a leak: cancel the pending work when the component unmounts ' +
      '(formerly react/no-is-mounted).',
  },
  {
    selector: `MemberExpression[object.type='ThisExpression'][property.name='transferPropsTo']`,
    message: 'Spread the props in JSX instead (formerly react/no-deprecated).',
  },
  {
    selector:
      `MethodDefinition[key.name='render'] > FunctionExpression > ` +
      'BlockStatement:not(:has(ReturnStatement))',
    message:
      'The render method of a class component returns what it renders ' +
      '(formerly react/require-render-return).',
  },
];
