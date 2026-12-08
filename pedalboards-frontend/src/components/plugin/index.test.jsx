// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';

// Stub
import { MemoryRouter } from 'react-router';

// Components
import Plugin from './index';

// Constants
import { UNNAMED_PLUGIN_TITLE } from '../../utils/plugin-title/constants';

const SCREENSHOT_URL = 'http://example.com/screenshot';
const THUMBNAIL_URL = 'http://example.com/thumbnail';
const COPY_200_URL = 'http://example.com/api/screenshots/abgate-200w-01234567.webp';
const COPY_400_URL = 'http://example.com/api/screenshots/abgate-261w-89abcdef.webp';

/**
 * Renders the plugin card in a router.
 *
 * @param {Object} [props] - Props of the card.
 * @returns {HTMLElement} The element that holds the card.
 */
const renderPlugin = props => render(<MemoryRouter><Plugin {...props} /></MemoryRouter>).container;

/** Gives the texts of the category tags of the card. */
const getTagTexts = () => {
  const list = screen.queryByRole('list', { name: 'Categories' });
  return list ? within(list).getAllByRole('listitem').map(item => item.textContent) : [];
};

it('renders every field of a plugin of the API', () => {
  const container = renderPlugin({
    _id: 'ghjklmljhjkjhj',
    author: { avatarUrl: 'http://example.com', name: 'Lorem' },
    brand: 'Guitarix',
    categories: ['Reverb', 'Delay'],
    controlPorts: [{
      default: 1, max: 2, min: 3, name: 'lorem'
    }],
    description: 'lorem impsum',
    imageHeight: 400,
    imageWidth: 400,
    label: 'Gx Reverb',
    name: 'GxReverb',
    pedalboardCount: 42,
    screenshotUrl: SCREENSHOT_URL,
    stable: true,
    thumbnailUrl: THUMBNAIL_URL,
    uri: 'http://example.com'
  });

  expect(screen.getByRole('article')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Gx Reverb' })).toBeDefined();
  expect(screen.getByText('Guitarix')).toBeDefined();
  expect(getTagTexts()).toEqual(['Reverb', 'Delay']);
  expect(container.querySelector('img').getAttribute('src')).toBe(SCREENSHOT_URL);
  expect(container.textContent).not.toContain('Lorem');
});

it('renders without props', () => {
  const container = renderPlugin();

  expect(screen.getByRole('heading', { name: UNNAMED_PLUGIN_TITLE })).toBeDefined();
  expect(container.querySelector('img')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByRole('list')).toBeNull();
  expect(container.textContent).not.toContain('undefined');
});

describe('link', () => {
  it('has a single link, named by the title, which leads to the page of the plugin', () => {
    renderPlugin({
      _id: 'abgate', label: 'abGate', brand: 'Antanas', categories: ['Dynamics'], screenshotUrl: SCREENSHOT_URL
    });

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe('abGate');
    expect(links[0].getAttribute('href')).toBe('/plugin/abgate');
    expect(links[0].closest('h2')).not.toBeNull();
  });

  it('encodes the id in the address', () => {
    renderPlugin({ _id: 'a/b c', label: 'abGate' });

    expect(screen.getByRole('link', { name: 'abGate' }).getAttribute('href')).toBe('/plugin/a%2Fb%20c');
  });

  it.each([
    ['no id', undefined],
    ['a blank id', '   '],
    ['an id that is not a text', 42]
  ])('shows the title without a link when the plugin has %s', (_case, id) => {
    renderPlugin({ _id: id, label: 'abGate' });

    expect(screen.getByRole('heading', { name: 'abGate' })).toBeDefined();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('names the link of a plugin without a label or a name with the generic title', () => {
    renderPlugin({ _id: 'abgate' });

    expect(screen.getByRole('link', { name: UNNAMED_PLUGIN_TITLE })).toBeDefined();
  });
});

describe('title', () => {
  it('falls back to the name when the label is blank', () => {
    renderPlugin({ label: '  ', name: 'abGate' });

    expect(screen.getByRole('heading', { name: 'abGate' })).toBeDefined();
  });

  it('displays fields holding markup as literal text', () => {
    const markup = '<b>x</b>';
    const container = renderPlugin({
      _id: 'abgate', brand: markup, categories: [markup], label: markup
    });

    expect(screen.getByRole('link').textContent).toBe(markup);
    expect(getTagTexts()).toEqual([markup]);
    expect(container.querySelector('b')).toBeNull();
  });
});

describe('brand', () => {
  it.each([
    ['missing', undefined],
    ['blank', '  '],
    ['not a text', 42]
  ])('is hidden when %s', (_case, brand) => {
    const container = renderPlugin({ label: 'abGate', brand });

    expect(container.querySelector('.plugin-card-brand')).toBeNull();
  });
});

describe('categories', () => {
  it.each([
    ['missing', undefined, []],
    ['null', null, []],
    ['not an array', 'Delay', []],
    ['empty', [], []],
    ['holding blank, repeated or non-string values', ['', '  ', 42, null, 'Delay', 'Delay'], ['Delay']]
  ])('shows only the usable categories when they are %s', (_case, categories, expected) => {
    renderPlugin({ categories });

    expect(getTagTexts()).toEqual(expected);
  });

  it('shows the categories as plain tags, not links', () => {
    renderPlugin({ _id: 'abgate', label: 'abGate', categories: ['Delay'] });

    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});

describe('picture', () => {
  /** Gives the picture of the card, which screen readers skip. */
  const getPicture = container => container.querySelector('img');

  it('is decorative, since the title names the card', () => {
    const container = renderPlugin({ label: 'abGate', screenshotUrl: SCREENSHOT_URL });

    expect(getPicture(container).getAttribute('alt')).toBe('');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it.each([
    ['missing', undefined],
    ['blank', ' '],
    ['not a text', 42]
  ])('shows the thumbnail when the screenshot is %s', (_case, screenshotUrl) => {
    const container = renderPlugin({ screenshotUrl, thumbnailUrl: THUMBNAIL_URL });

    expect(getPicture(container).getAttribute('src')).toBe(THUMBNAIL_URL);
  });

  it('is left out when the screenshot and the thumbnail are missing', () => {
    const container = renderPlugin({ screenshotUrl: '', thumbnailUrl: null });

    expect(getPicture(container)).toBeNull();
    expect(container.querySelector('.plugin-card-stage')).not.toBeNull();
  });

  it('gets the size of the API and loads at once by default', () => {
    const container = renderPlugin({ screenshotUrl: SCREENSHOT_URL, imageWidth: 261, imageHeight: 430 });

    const picture = getPicture(container);
    expect(picture.getAttribute('width')).toBe('261');
    expect(picture.getAttribute('height')).toBe('430');
    expect(picture.hasAttribute('loading')).toBe(false);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['zero', 0],
    ['negative', -261],
    ['not a number', NaN],
    ['a string', '261']
  ])('has no size when the size of the API is %s', (_case, size) => {
    const container = renderPlugin({ screenshotUrl: SCREENSHOT_URL, imageWidth: size, imageHeight: size });

    const picture = getPicture(container);
    expect(picture.hasAttribute('width')).toBe(false);
    expect(picture.hasAttribute('height')).toBe(false);
  });

  it('loads only near the viewport when lazy', () => {
    const container = renderPlugin({ screenshotUrl: SCREENSHOT_URL, isScreenshotLazy: true });

    expect(getPicture(container).getAttribute('loading')).toBe('lazy');
  });

  it('offers the copies of the screenshot for the width of the pedal, and keeps the size of the screenshot', () => {
    const container = renderPlugin({
      screenshotUrl: SCREENSHOT_URL,
      screenshotCopies: [{ url: COPY_400_URL, width: 261 }, { url: COPY_200_URL, width: 200 }],
      imageWidth: 261,
      imageHeight: 430,
      isScreenshotLazy: true
    });

    const picture = getPicture(container);
    expect(picture.getAttribute('src')).toBe(COPY_200_URL);
    expect(picture.getAttribute('srcset')).toBe(`${COPY_200_URL} 200w, ${COPY_400_URL} 261w`);
    expect(picture.getAttribute('sizes')).toBe('116px');
    expect(picture.getAttribute('width')).toBe('261');
    expect(picture.getAttribute('height')).toBe('430');
    expect(picture.getAttribute('loading')).toBe('lazy');
  });

  it.each([
    ['missing', undefined],
    ['empty', []],
    ['not a list', 'copies'],
    ['made of invalid copies', [{ url: '', width: 200 }, { url: COPY_200_URL, width: 0 }, null]]
  ])('shows the screenshot itself when its copies are %s', (_case, screenshotCopies) => {
    const container = renderPlugin({ screenshotUrl: SCREENSHOT_URL, screenshotCopies });

    const picture = getPicture(container);
    expect(picture.getAttribute('src')).toBe(SCREENSHOT_URL);
    expect(picture.hasAttribute('srcset')).toBe(false);
    expect(picture.hasAttribute('sizes')).toBe(false);
  });

  it('ignores the copies of a missing screenshot and shows the thumbnail', () => {
    const container = renderPlugin({ thumbnailUrl: THUMBNAIL_URL, screenshotCopies: [{ url: COPY_200_URL, width: 200 }] });

    const picture = getPicture(container);
    expect(picture.getAttribute('src')).toBe(THUMBNAIL_URL);
    expect(picture.hasAttribute('srcset')).toBe(false);
  });
});

describe('favourite and compare controls', () => {
  const PLUGIN = { _id: 'abgate', label: 'abGate', brand: 'Antanas' };

  it('shows no control without their callbacks', () => {
    renderPlugin(PLUGIN);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('shows a heart beside the title, which calls back with the id of the plugin', () => {
    const onFavouriteToggle = vi.fn();
    const container = renderPlugin({ ...PLUGIN, isFavourite: true, onFavouriteToggle });

    const heart = screen.getByRole('button', { name: 'Favourite abGate', pressed: true });
    fireEvent.click(heart);

    expect(container.querySelector('.plugin-card-heading').contains(heart)).toBe(true);
    expect(onFavouriteToggle).toHaveBeenCalledWith('abgate');
  });

  it('shows a "Compare" checkbox at the foot of the card, which calls back with the id and the title', () => {
    const onCompareToggle = vi.fn();
    const container = renderPlugin({ ...PLUGIN, label: '', name: 'abGate mono', onCompareToggle });

    const checkbox = screen.getByRole('checkbox', { name: 'Compare abGate mono' });
    fireEvent.click(checkbox);

    expect(checkbox.checked).toBe(false);
    expect(container.querySelector('.plugin-card-actions').contains(checkbox)).toBe(true);
    expect(onCompareToggle).toHaveBeenCalledWith({ id: 'abgate', label: 'abGate mono' });
  });

  it('ticks the checkbox of a plugin of the selection', () => {
    renderPlugin({ ...PLUGIN, isCompared: true, onCompareToggle: vi.fn() });

    expect(screen.getByRole('checkbox').checked).toBe(true);
  });

  it('keeps one link per card, the controls being apart from it', () => {
    renderPlugin({ ...PLUGIN, onFavouriteToggle: vi.fn(), onCompareToggle: vi.fn() });

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link').contains(screen.getByRole('button'))).toBe(false);
  });

  it('shows "Add to board" before the checkbox, which calls back with the id of the plugin', () => {
    const onBoardToggle = vi.fn();
    const container = renderPlugin({ ...PLUGIN, onBoardToggle, onCompareToggle: vi.fn() });

    const button = screen.getByRole('button', { name: 'Add to board, abGate', pressed: false });
    fireEvent.click(button);

    expect(onBoardToggle).toHaveBeenCalledWith('abgate');
    const actions = container.querySelector('.plugin-card-actions');
    expect(actions.firstElementChild).toBe(button);
    expect(actions.contains(screen.getByRole('checkbox'))).toBe(true);
    expect(screen.getByRole('link').contains(button)).toBe(false);
  });

  it('reads "On your board" for a plugin of the board', () => {
    renderPlugin({ ...PLUGIN, isOnBoard: true, onBoardToggle: vi.fn() });

    expect(screen.getByRole('button', { name: 'On your board, abGate', pressed: true })).toBeDefined();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it.each([
    ['without an id', { ...PLUGIN, _id: '' }],
    [
      'with callbacks that are not functions',
      {
        ...PLUGIN, onFavouriteToggle: 'x', onCompareToggle: true, onBoardToggle: 1
      }
    ]
  ])('shows no control %s', (_case, props) => {
    const container = renderPlugin({
      onFavouriteToggle: vi.fn(), onCompareToggle: vi.fn(), onBoardToggle: vi.fn(), ...props
    });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(container.querySelector('.plugin-card-actions')).toBeNull();
  });
});
