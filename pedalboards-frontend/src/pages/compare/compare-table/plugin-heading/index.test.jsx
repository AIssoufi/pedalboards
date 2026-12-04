// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import PluginHeading from '.';

const ABGATE = {
  _id: 'abgate',
  label: 'abGate',
  screenshotUrl: 'http://example.com/screenshot',
  thumbnailUrl: 'http://example.com/thumbnail',
  imageWidth: 261,
  imageHeight: 430
};

/**
 * Renders the heading in a router, which its link needs.
 *
 * @param {Object} [props] - Props of the heading.
 * @returns {HTMLElement} The element that holds the heading.
 */
const renderHeading = props => render(<MemoryRouter><PluginHeading {...props} /></MemoryRouter>).container;

it('links the title to the page of the plugin, before its pedal', () => {
  const container = renderHeading({ plugin: ABGATE });

  const link = screen.getByRole('link', { name: 'abGate' });
  expect(link.getAttribute('href')).toBe('/plugin/abgate');
  expect(container.querySelector('.compare-plugin-heading').firstElementChild).toBe(link);
});

it('shows the screenshot of the pedal, decorative, with its size', () => {
  const container = renderHeading({ plugin: ABGATE });

  const picture = container.querySelector('img');
  expect(picture.getAttribute('src')).toBe(ABGATE.screenshotUrl);
  expect(picture.getAttribute('alt')).toBe('');
  expect(picture.getAttribute('width')).toBe('261');
  expect(picture.getAttribute('height')).toBe('430');
});

it('falls back to the thumbnail, and leaves out a bad size', () => {
  const container = renderHeading({ plugin: { ...ABGATE, screenshotUrl: ' ', imageWidth: -4, imageHeight: '430' } });

  const picture = container.querySelector('img');
  expect(picture.getAttribute('src')).toBe(ABGATE.thumbnailUrl);
  expect(picture.hasAttribute('width')).toBe(false);
  expect(picture.hasAttribute('height')).toBe(false);
});

it('shows no picture without a screenshot nor a thumbnail', () => {
  const container = renderHeading({ plugin: { _id: 'abgate', name: 'abGate' } });

  expect(container.querySelector('img')).toBeNull();
});

it('removes the plugin from its button, named after it', () => {
  const onRemove = vi.fn();
  renderHeading({ plugin: ABGATE, onRemove });

  fireEvent.click(screen.getByRole('button', { name: 'Remove abGate from comparison' }));

  expect(onRemove).toHaveBeenCalledWith('abgate');
});

it.each([
  ['without a callback', { plugin: ABGATE }],
  ['for a plugin without an id', { plugin: { label: 'abGate' }, onRemove: vi.fn() }]
])('shows no remove button %s', (_case, props) => {
  renderHeading(props);

  expect(screen.queryByRole('button')).toBeNull();
});

it.each([undefined, null])('names a plugin given as %j with the generic title', (plugin) => {
  renderHeading({ plugin });

  expect(screen.getByRole('link', { name: 'Unnamed plugin' }).getAttribute('href')).toBe('/plugins');
});
