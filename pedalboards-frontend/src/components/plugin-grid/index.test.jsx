// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import PluginGrid from './index';

const EMPTY_STATE_TEXT = 'No plugin matches your search!';
const PLUGINS = [
  { _id: 'abgate', name: 'abGate', brand: 'abGate' },
  { _id: 'auto-wah', name: 'Wah', brand: 'MDA' }
];

/**
 * Renders the grid in a router, which the links of its cards need.
 *
 * @param {object} props - Props of the grid.
 */
const renderGrid = props => render(<MemoryRouter><PluginGrid {...props} /></MemoryRouter>);

it('renders its empty state without props', () => {
  renderGrid();

  expect(screen.getByText(EMPTY_STATE_TEXT)).toBeDefined();
});

it('renders its empty state with an empty list', () => {
  renderGrid({ plugins: [] });

  expect(screen.getByText(EMPTY_STATE_TEXT)).toBeDefined();
});

it.each([
  ['null', null],
  ['an object', {}],
  ['a string', 'abc']
])('renders its empty state when the plugins are %s', (description, plugins) => {
  renderGrid({ plugins });

  expect(screen.getByText(EMPTY_STATE_TEXT)).toBeDefined();
});

it('shows the text it is given in place of its empty state', () => {
  renderGrid({ plugins: [], emptyText: 'No plugins in the catalogue yet.' });

  expect(screen.getByText('No plugins in the catalogue yet.')).toBeDefined();
  expect(screen.queryByText(EMPTY_STATE_TEXT)).toBeNull();
});

it.each([[null], [''], ['  '], [3]])('renders its empty state when its text is %j', (emptyText) => {
  renderGrid({ emptyText });

  expect(screen.getByText(EMPTY_STATE_TEXT)).toBeDefined();
});

it.each([
  ['the cards', { plugins: PLUGINS }],
  ['the placeholder cards', { plugins: [], isLoading: true }]
])('shows %s without the text of an empty grid', (_case, props) => {
  renderGrid({ ...props, emptyText: 'No plugins in the catalogue yet.' });

  expect(screen.queryByText('No plugins in the catalogue yet.')).toBeNull();
});

it('renders a card linking to the details of each plugin', () => {
  renderGrid({ plugins: PLUGINS });

  const hrefs = screen.getAllByRole('link')
    .map(link => link.getAttribute('href'))
    .filter(href => href.startsWith('/plugin/'));
  expect(hrefs).toEqual(['/plugin/abgate', '/plugin/auto-wah']);
  expect(screen.queryByText(EMPTY_STATE_TEXT)).toBeNull();
});

it('lists the cards, so that screen readers tell how many plugins the page holds', () => {
  const { container } = renderGrid({ plugins: PLUGINS });

  const grid = container.querySelector('.plugin-grid');
  expect(grid.tagName).toBe('UL');
  expect([...grid.children].map(item => item.tagName)).toEqual(['LI', 'LI']);
});

it('loads the screenshots of the first row at once, the others once they near the viewport', () => {
  const plugins = Array.from({ length: 7 }, (value, index) => ({
    _id: `plugin-${index}`, screenshotUrl: `http://example.com/screenshot-${index}`
  }));
  const { container } = renderGrid({ plugins });

  const loadings = [...container.querySelectorAll('img')]
    .map(screenshot => screenshot.getAttribute('loading'));
  expect(loadings).toEqual([null, null, null, null, 'lazy', 'lazy', 'lazy']);
});

it('shows placeholder cards, hidden from screen readers, in place of the cards while loading', () => {
  const { container } = renderGrid({ plugins: PLUGINS, isLoading: true });

  // The page that shows the grid announces the waiting in its own status region
  expect(screen.queryByRole('status')).toBeNull();
  expect(container.textContent).toBe('');
  expect(screen.queryAllByRole('link')).toHaveLength(0);
  expect(screen.queryByRole('list')).toBeNull();
  expect(container.querySelectorAll('.plugin-card-placeholder')).toHaveLength(10);
});

it.each([
  ['the size of a page', 4, 4],
  ['more than the largest page', 500, 100],
  ['zero', 0, 10],
  ['not a whole number', 2.5, 10],
  ['a text', '4', 10]
])('shows as many placeholder cards as asked for when it is %s', (_case, placeholderCount, expected) => {
  const { container } = renderGrid({ isLoading: true, placeholderCount });

  expect(container.querySelectorAll('.plugin-card-placeholder')).toHaveLength(expected);
});

it('shows the placeholders for a truthy isLoading that is not a boolean', () => {
  const { container } = renderGrid({ plugins: PLUGINS, isLoading: 'yes' });

  expect(container.querySelectorAll('.plugin-card-placeholder')).toHaveLength(10);
});

it.each([
  ['missing', undefined],
  ['null', null],
  ['zero', 0],
  ['empty', '']
])('shows the cards when isLoading is %s', (description, isLoading) => {
  const { container } = renderGrid({ plugins: PLUGINS, isLoading });

  expect(container.querySelector('.plugin-card-placeholder')).toBeNull();
  expect(screen.getAllByRole('link').length).toBeGreaterThan(0);
});

describe('favourites and compare selection', () => {
  it('fills the hearts of the favourites and ticks the plugins of the selection', () => {
    renderGrid({
      plugins: PLUGINS,
      favouriteIds: ['auto-wah'],
      onFavouriteToggle: vi.fn(),
      comparedIds: ['abgate'],
      onCompareToggle: vi.fn()
    });

    const pressed = screen.getAllByRole('button').map(button => button.getAttribute('aria-pressed'));
    const ticked = screen.getAllByRole('checkbox').map(checkbox => checkbox.checked);
    expect(pressed).toEqual(['false', 'true']);
    expect(ticked).toEqual([true, false]);
  });

  it('calls back with the plugin of a card', () => {
    const onFavouriteToggle = vi.fn();
    const onCompareToggle = vi.fn();
    renderGrid({ plugins: PLUGINS, onFavouriteToggle, onCompareToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Favourite Wah' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Compare abGate' }));

    expect(onFavouriteToggle).toHaveBeenCalledWith('auto-wah');
    expect(onCompareToggle).toHaveBeenCalledWith({ id: 'abgate', label: 'abGate' });
  });

  it('shows no control without callbacks, and reads ids that are not a list as none', () => {
    renderGrid({
      plugins: PLUGINS, favouriteIds: 'abgate', comparedIds: null, boardIds: 'abgate'
    });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('pedalboard', () => {
  it('marks the plugins of the board, and calls back with the plugin of a card', () => {
    const onBoardToggle = vi.fn();
    renderGrid({ plugins: PLUGINS, boardIds: ['auto-wah'], onBoardToggle });

    expect(screen.getByRole('button', { name: 'Add to board, abGate', pressed: false })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'On your board, Wah', pressed: true }));

    expect(onBoardToggle).toHaveBeenCalledWith('auto-wah');
  });

  it('reads board ids that are not a list as an empty board', () => {
    renderGrid({ plugins: PLUGINS, boardIds: { abgate: true }, onBoardToggle: vi.fn() });

    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });
});
