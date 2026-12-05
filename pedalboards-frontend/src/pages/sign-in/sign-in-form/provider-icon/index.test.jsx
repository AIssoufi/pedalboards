// Dependencies
import { render } from '@testing-library/react';

// Components
import ProviderIcon from '.';

/**
 * Renders the mark of a provider.
 *
 * @param {import('.').ProviderIconProps} [props]
 * @returns {SVGElement|null} The mark, null when nothing renders.
 */
const renderIcon = props => render(<ProviderIcon {...props} />).container.querySelector('svg');

it('draws the mark of GitHub, of the color of the text', () => {
  const icon = renderIcon({ provider: 'github' });

  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect([...icon.querySelectorAll('path')].map(path => path.getAttribute('class'))).toEqual(['provider-icon-github']);
});

it('draws the mark of Google in its four colors', () => {
  const icon = renderIcon({ provider: 'google' });

  expect([...icon.querySelectorAll('path')].map(path => path.getAttribute('class'))).toEqual([
    'provider-icon-google-blue', 'provider-icon-google-green', 'provider-icon-google-yellow', 'provider-icon-google-red'
  ]);
});

it.each([['another provider', { provider: 'apple' }], ['no props', undefined]])('draws nothing for %s', (description, props) => {
  expect(renderIcon(props)).toBeNull();
});
