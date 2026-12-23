// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';

// Stub
import { MemoryRouter } from 'react-router';

// Components
import PedalboardDetails from './index';

const LOADER_TEXT = 'Loading...';

const AUTOFILTER = {
  _id: 'c-autofilter',
  author: { name: 'MOD Team' },
  brand: 'CAPS',
  categories: ['Filter'],
  controlPorts: [
    {
      name: 'Mode', min: 0, max: 1, default: 0
    },
    {
      name: 'Q', min: 0, max: 1, default: 0.27000001072883606
    }
  ],
  description: 'A versatile selection of filters.\n\nsource: http://quitte.de/dsp/caps.html#AutoFilter',
  label: 'AutoFilter',
  name: 'C* AutoFilter',
  screenshotUrl: 'https://example.com/screenshot',
  imageWidth: 357,
  imageHeight: 430,
  uri: 'http://moddevices.com/plugins/caps/AutoFilter',
  version: '1:9.24-9',
  officialUrl: 'http://quitte.de/dsp/caps.html#AutoFilter',
  systems: { linux: ['ladspa'], macos: ['ladspa'] },
  price: 'free',
  licence: 'GPL-3.0-or-later',
  package: 'CAPS'
};

/**
 * Renders the details of a plugin in a router.
 *
 * @param {Object} [props] - Props of the details.
 * @returns {HTMLElement} The element that holds the details.
 */
const renderDetails = props => render(
  <MemoryRouter><PedalboardDetails {...props} /></MemoryRouter>
).container;

it('shows the breadcrumb, the author, the title, the category and the version', () => {
  renderDetails(AUTOFILTER);
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  const categories = screen.getByRole('list', { name: 'Categories' });

  expect(breadcrumb.textContent).toBe('Catalogue/Filter/AutoFilter');
  expect(screen.getByText('MOD Team')).toBeDefined();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AutoFilter');
  expect(within(categories).getByRole('link', { name: 'Filter' }).getAttribute('href')).toBe('/plugins?category=Filter');
  expect(screen.getByText('v1:9.24-9')).toBeDefined();
});

it('shows the screenshot on its stage, with the bypass button', () => {
  renderDetails(AUTOFILTER);

  expect(screen.getByRole('img', { name: 'Screenshot of AutoFilter' }).getAttribute('src')).toBe(AUTOFILTER.screenshotUrl);
  expect(screen.getByRole('button', { name: 'Effect on, click to bypass' })).toBeDefined();
});

it('shows the description without its source line, which never stands for a missing official page', () => {
  renderDetails({ ...AUTOFILTER, officialUrl: null });

  expect(screen.getByText('A versatile selection of filters.')).toBeDefined();
  expect(screen.queryByText(/source/i)).toBeNull();
  expect(screen.getByText('No official page is known for this plugin. In the CAPS download.')).toBeDefined();
  expect(document.querySelector('a[href*="quitte.de"]')).toBeNull();
});

it('shows the published facts between the actions and the controls, then the identifier', () => {
  const container = renderDetails({ ...AUTOFILTER, onBoardToggle: () => {} });
  const info = container.querySelector('.details-info');

  expect(screen.getByRole('link', { name: 'Official page' }).getAttribute('href')).toBe(AUTOFILTER.officialUrl);
  expect([...container.querySelectorAll('dt')].map(term => [term.textContent, term.nextElementSibling.textContent])).toEqual([
    ['Runs on', 'Linux: LADSPAmacOS: LADSPA'],
    ['Price', 'Free'],
    ['Licence', 'GPL-3.0-or-later'],
    ['Plugin identifier', AUTOFILTER.uri]
  ]);
  expect([...info.children].map(child => child.classList[0])).toEqual([
    'details-heading', 'details-description', 'details-actions', 'plugin-facts', 'controls-panel', 'info-boxes', 'report-link'
  ]);
});

it('says under the actions which download holds the plugin', () => {
  renderDetails(AUTOFILTER);

  expect(screen.getByText('Opens quitte.de in a new tab. In the CAPS download.')).toBeDefined();
});

it.each([undefined, null, '  '])('names the site of the official page alone for a download of %j', (packageName) => {
  renderDetails({ ...AUTOFILTER, package: packageName });

  expect(screen.getByText('Opens quitte.de in a new tab.')).toBeDefined();
});

it('opens with its facts said missing while the API does not send them', () => {
  renderDetails({
    ...AUTOFILTER,
    officialUrl: undefined,
    systems: undefined,
    price: undefined,
    licence: undefined,
    package: undefined
  });

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AutoFilter');
  expect(screen.getByText('No official page is known for this plugin.')).toBeDefined();
  expect(screen.getAllByText('Unknown')).toHaveLength(3);
});

it('displays a description holding markup as literal text', () => {
  renderDetails({ description: '<b>x</b>' });

  const description = screen.getByText('<b>x</b>');
  expect(description.tagName).toBe('P');
  expect(description.querySelector('b')).toBeNull();
});

it('shows a control of each port, which the reset puts back', () => {
  renderDetails(AUTOFILTER);
  const q = screen.getByRole('slider', { name: 'Q' });

  fireEvent.change(q, { target: { value: '0.9' } });
  expect(q.value).toBe('0.9');
  fireEvent.click(screen.getByRole('button', { name: 'Reset to defaults' }));

  expect(q.value).toBe('0.27');
  expect(screen.getAllByRole('slider')).toHaveLength(2);
});

it.each([
  ['no control port', []],
  ['control ports that are missing', null],
  ['control ports that are not a list', 'Delay'],
  ['entries that are not objects', [null, 'Gain']]
])('hides the controls panel for %s', (description, controlPorts) => {
  renderDetails({ ...AUTOFILTER, controlPorts });

  expect(screen.queryByRole('region', { name: 'Controls' })).toBeNull();
  expect(screen.queryByRole('slider')).toBeNull();
});

it('toggles the favourite and the comparison', () => {
  const onFavouriteToggle = vi.fn();
  const onCompareToggle = vi.fn();
  renderDetails({
    ...AUTOFILTER, isFavourite: true, onFavouriteToggle, onCompareToggle
  });

  fireEvent.click(screen.getByRole('button', { name: 'Favourite' }));
  fireEvent.click(screen.getByRole('button', { name: 'Compare' }));

  expect(screen.getByRole('button', { name: 'Favourite' }).getAttribute('aria-pressed')).toBe('true');
  expect(onFavouriteToggle).toHaveBeenCalledTimes(1);
  expect(onCompareToggle).toHaveBeenCalledTimes(1);
});

it('shows the plugins that pair well, from the first category', () => {
  renderDetails({
    ...AUTOFILTER,
    categories: ['Filter', 'Equaliser'],
    relatedPlugins: [{ _id: 'highpassfilter', label: 'HighPassFilter', brand: 'Guitarix', categories: ['Filter'] }]
  });
  const section = screen.getByRole('region', { name: 'Pairs well with' });

  expect(within(section).getByRole('link', { name: 'See all Filter plugins' })).toBeDefined();
  expect(within(section).getByRole('link', { name: 'HighPassFilter Guitarix, Filter' }).getAttribute('href')).toBe('/plugin/highpassfilter');
});

it('hides the plugins that pair well without any', () => {
  renderDetails(AUTOFILTER);

  expect(screen.queryByRole('region', { name: 'Pairs well with' })).toBeNull();
});

it.each([undefined, null, '', '   '])('names a plugin with a label of %j by its name everywhere', (label) => {
  renderDetails({ ...AUTOFILTER, label });

  const titles = screen.getAllByRole('heading', { level: 1 });
  expect(titles.map(title => title.textContent)).toEqual(['C* AutoFilter']);
  expect(titles[0].getAttribute('tabindex')).toBe('-1');
  expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toBe('Catalogue/Filter/C* AutoFilter');
  expect(screen.getByRole('img', { name: 'Screenshot of C* AutoFilter' })).toBeDefined();
});

it('names the drawn pedal of a plugin without a label nor a screenshot by its name', () => {
  const container = renderDetails({ ...AUTOFILTER, label: '   ', screenshotUrl: '' });

  expect(container.querySelector('.ghost-pedal-name').textContent).toBe('C* AutoFilter');
});

it('shows the label alone when the plugin has one, never its name', () => {
  const container = renderDetails(AUTOFILTER);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AutoFilter');
  expect(container.textContent).not.toContain('C* AutoFilter');
});

it('titles a plugin without a label nor a name generically, with a generic text for its screenshot', () => {
  renderDetails({ ...AUTOFILTER, label: '', name: '  ' });

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Unnamed plugin');
  expect(screen.getByRole('img', { name: 'Plugin screenshot' })).toBeDefined();
});

it('draws a pedal when the screenshot is missing', () => {
  const container = renderDetails({ ...AUTOFILTER, screenshotUrl: '' });

  expect(screen.queryByRole('img')).toBeNull();
  expect(container.querySelector('.ghost-pedal-plate').textContent).toBe('CAPS');
});

it('renders without props', () => {
  const container = renderDetails();

  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getAllByRole('heading').map(heading => heading.textContent)).toEqual(['Unnamed plugin']);
  expect(screen.queryByRole('slider')).toBeNull();
  expect(container.querySelector('.details-meta, .details-description, .info-boxes')).toBeNull();
  expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toBe('Catalogue/Unnamed plugin');
  expect(container.textContent).not.toContain('undefined');
});

it.each([
  ['null', null],
  ['not arrays', 'Delay']
])('renders when the author, categories and control ports are %s', (description, value) => {
  const container = renderDetails({ author: value, categories: value, controlPorts: value });

  expect(container.querySelector('.details-categories')).toBeNull();
  expect(container.textContent).not.toContain('undefined');
});

it('skips the categories that cannot be shown', () => {
  renderDetails({ categories: ['', null, '  ', 'Delay', 'Delay'] });

  expect(within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('link').map(link => link.textContent)).toEqual(['Delay']);
});

it('encodes the categories of the filter links', () => {
  const container = renderDetails({ categories: ['A&B', 'C++'] });

  const hrefs = [...container.querySelectorAll('.details-category')].map(link => link.getAttribute('href'));
  expect(hrefs).toEqual(['/plugins?category=A%26B', '/plugins?category=C%2B%2B']);
});

it.each([
  ['an HTTP identifier', 'http://moddevices.com/plugins/mda/Overdrive'],
  ['a URN', 'urn:maxgen:WOV_gendsp']
])('shows %s once, as plain text', (description, uri) => {
  const container = renderDetails({ uri });

  expect(container.textContent.split(uri)).toHaveLength(2);
  expect(screen.queryByRole('link', { name: uri })).toBeNull();
});

it.each([
  ['missing', undefined],
  ['empty', ''],
  ['made only of spaces', '   '],
  ['a number', 42]
])('shows no version when it is %s', (description, version) => {
  const container = renderDetails({ version, categories: ['Delay'] });

  expect(container.querySelector('.details-version')).toBeNull();
});

it.each([1, 42])('shows a pedalboard count of %s as text', (pedalboardCount) => {
  renderDetails({ pedalboardCount });

  expect(screen.getByText('Pedalboards using it')).toBeDefined();
  expect(screen.getByText(String(pedalboardCount)).tagName).toBe('DD');
});

it.each([0, undefined, null, NaN, -1, 'abc'])('shows no pedalboard count when it is %j', (pedalboardCount) => {
  renderDetails({ pedalboardCount });

  expect(screen.queryByText('Pedalboards using it')).toBeNull();
});

it('shows the loader in place of the details while loading', () => {
  renderDetails({ label: 'Gx Overdrive', isLoading: true });

  expect(screen.getByText(LOADER_TEXT)).toBeDefined();
  expect(screen.queryByText('Gx Overdrive')).toBeNull();
});

it('leaves the waiting to the status region of the page, with a loader that is no status', () => {
  renderDetails({ isLoading: true });

  expect(screen.getByText(LOADER_TEXT)).toBeDefined();
  expect(screen.queryByRole('status')).toBeNull();
});

describe('the report of the plugin', () => {
  /**
   * Reads the subject and the body of the email of the report link.
   *
   * @returns {{ subject: string | null, body: string | null }} The fields of the email.
   */
  const readReport = () => {
    const href = screen.getByRole('link', { name: 'Report this plugin' }).getAttribute('href');
    expect(href.startsWith('mailto:contact@issoufi.fr?')).toBe(true);
    const params = new URLSearchParams(href.split('?')[1]);
    return { subject: params.get('subject'), body: params.get('body') };
  };

  it('lets anyone report the plugin to the owner, after its boxes', () => {
    renderDetails(AUTOFILTER);

    const link = screen.getByRole('link', { name: 'Report this plugin' });
    const identifier = screen.getByText('http://moddevices.com/plugins/caps/AutoFilter');

    expect(identifier.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(readReport()).toEqual({
      subject: 'Report: AutoFilter',
      body: 'https://pedalboards.issoufi.fr/plugin/c-autofilter\r\nWhy should it be removed?'
    });
  });

  it('names a plugin without a label by its name, and encodes its id', () => {
    renderDetails({ ...AUTOFILTER, _id: 'a/b c', label: '' });

    expect(readReport()).toEqual({
      subject: 'Report: C* AutoFilter',
      body: 'https://pedalboards.issoufi.fr/plugin/a%2Fb%20c\r\nWhy should it be removed?'
    });
  });

  it('keeps the link without an id or a name', () => {
    renderDetails({});

    expect(readReport().body).toBe('https://pedalboards.issoufi.fr/plugins\r\nWhy should it be removed?');
  });
});

it('shows the loader for a truthy isLoading that is not a boolean', () => {
  renderDetails({ isLoading: 'yes' });

  expect(screen.getByText(LOADER_TEXT)).toBeDefined();
});

it.each([
  ['missing', undefined],
  ['null', null],
  ['zero', 0],
  ['empty', '']
])('shows the details when isLoading is %s', (description, isLoading) => {
  renderDetails({ label: 'Gx Overdrive', isLoading });

  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Gx Overdrive');
});
