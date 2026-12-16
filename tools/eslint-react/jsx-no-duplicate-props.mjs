// The local rule that reports a prop given twice to a JSX element, as react/jsx-no-duplicate-props
// did: @eslint-react leaves that check to TypeScript, which does not check the apps

import { readPropName } from './utils.mjs';

/** @type {import('eslint').Rule.RuleModule} */
export const jsxNoDuplicateProps = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow a prop given twice to a JSX element, where the last one wins',
    },
    schema: [],
    messages: {
      duplicateProp: 'The prop {{name}} is given twice: the last one wins.',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const seenNames = new Set();

        for (const attribute of node.attributes) {
          // A spread holds props that only the runtime knows
          if (attribute.type !== 'JSXAttribute') continue;

          const name = readPropName(attribute.name);

          if (seenNames.has(name)) {
            context.report({ node: attribute, messageId: 'duplicateProp', data: { name } });
          }
          seenNames.add(name);
        }
      },
    };
  },
};
