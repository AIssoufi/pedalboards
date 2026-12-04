// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import PairsWellWith from '.';

const PLUGINS = [
  {
    _id: 'tap-equalizer-bw', label: 'Equalizer/B', brand: 'TAP', categories: ['Filter', 'Equaliser'], thumbnailUrl: 'https://a/thumb'
  },
  {
    _id: 'highpassfilter', label: 'HighPassFilter', brand: 'Guitarix', categories: ['Filter'], screenshotUrl: 'https://b/shot'
  }
];

const renderSection = props => render(<MemoryRouter><PairsWellWith {...props} /></MemoryRouter>);

it('links to the page of each plugin, with its brand and its own category', () => {
  renderSection({ category: 'Filter', plugins: PLUGINS });
  const section = screen.getByRole('region', { name: 'Pairs well with' });
  const links = within(section).getAllByRole('link');

  expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
    ['See all Filter plugins', '/plugins?category=Filter'],
    ['Equalizer/B TAP, Equaliser', '/plugin/tap-equalizer-bw'],
    ['HighPassFilter Guitarix, Filter', '/plugin/highpassfilter']
  ]);
});

it('shows the thumbnail, or else the screenshot, hidden from screen readers', () => {
  const { container } = renderSection({ category: 'Filter', plugins: PLUGINS });
  const pictures = [...container.querySelectorAll('.related-plugin-picture img')];

  expect(pictures.map(picture => picture.getAttribute('src'))).toEqual(['https://a/thumb', 'https://b/shot']);
  expect(pictures.every(picture => picture.getAttribute('alt') === '')).toBe(true);
});

it('names a plugin without a label by its name', () => {
  renderSection({ category: 'Filter', plugins: [{ _id: 'c-spice', name: 'C* Spice' }] });

  expect(screen.getByRole('link', { name: 'C* Spice' })).toBeDefined();
});

it('skips the plugins without an id', () => {
  renderSection({ category: 'Filter', plugins: [null, { label: 'No id' }, { _id: '  ' }, PLUGINS[0]] });

  expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

it.each([
  ['no plugin', { category: 'Filter', plugins: [] }],
  ['no valid plugin', { category: 'Filter', plugins: [{ label: 'No id' }] }],
  ['plugins that are not a list', { category: 'Filter', plugins: { _id: 'a' } }],
  ['no category', { plugins: PLUGINS }],
  ['a blank category', { category: '  ', plugins: PLUGINS }],
  ['no prop', {}]
])('hides the section for %s', (description, props) => {
  const { container } = renderSection(props);

  expect(container.innerHTML).toBe('');
});
