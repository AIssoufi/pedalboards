import {
  act, fireEvent, render, screen, waitFor, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import setupStore from '../redux/store';
import App from './App';
import { jsonResponse } from '../test-utils/fetch';

const EMPTY_CATALOGUE_TEXT = 'No plugins in the catalogue yet.';
// The status region of the page reads the same text as the grid
const GRID_ONLY = { ignore: '[role="status"]' };
const EMPTY_DETAILS_TEXT = 'No data available';
// Answer of the API for a list without plugins
const EMPTY_PLUGIN_LIST = { data: [], count: 0, numberPages: 0 };
const PLUGIN_ID = '5c0d2b8f';
const PLUGIN_LABEL = 'MDA Overdrive';
const PLUGIN = { _id: PLUGIN_ID, label: PLUGIN_LABEL };
// Answer of the API for a list of that plugin alone
const PLUGIN_LIST = { data: [PLUGIN], count: 1, numberPages: 1 };
// Main heading of the catalogue
const CATALOGUE_HEADING = 'Find the pedal. Build the board.';
// Main heading of the missing page
const NOT_FOUND_HEADING = 'This page isn\'t plugged in.';
// Message of the page of a plugin that fails to load
const LOAD_ERROR_TEXT = 'Could not load this plugin. Check your connection and try again.';
const NOT_FOUND_STATUS = 404;
const SERVER_ERROR_STATUS = 500;

// A visitor signed out, whose session the header does not fetch again: each test counts the
// fetches of its page
const SIGNED_OUT_STATE = { account: { status: 'signedOut', member: null } };

// The API answers a plugin at /api/plugin/:id, and the lists at /api/plugins
const isPluginUrl = url => String(url).includes('/api/plugin/');
// The lists of plugins, apart from the brands and the categories of the filters at /api/facets
const isPluginListUrl = url => String(url).includes('/api/plugins');

/**
 * Renders the app at a URL of the browser, with an empty list to each fetch of the plugins.
 *
 * @param {Object} params
 * @param {string} params.url - URL the browser shows when the app starts, such as '/plugin/2'.
 * @param {Object} [params.plugin] - Plugin that the API answers to the fetch of a plugin, none
 *   when omitted.
 * @param {Object} [params.list] - Answer of the API to each fetch of the plugins, empty when
 *   omitted.
 */
const renderAt = ({ url, plugin, list = EMPTY_PLUGIN_LIST }) => {
  vi.spyOn(window, 'fetch').mockImplementation(url => Promise.resolve(jsonResponse({
    body: isPluginUrl(url) ? { data: plugin } : list
  })));
  window.history.pushState({}, '', url);

  render(
    <Provider store={setupStore({ preloadedState: SIGNED_OUT_STATE })}>
      <App />
    </Provider>
  );
};

// Link of the main navigation of the header, apart from the breadcrumb of a plugin page
const getNavLink = name => within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name });

const fetchedUrls = () => window.fetch.mock.calls.map(([url]) => String(url));

afterEach(() => {
  vi.restoreAllMocks();
  window.history.pushState({}, '', '/');
});

it('renders without crashing', async () => {
  renderAt({ url: '/plugins' });

  expect(screen.getByRole('link', { name: 'Catalogue' })).toBeDefined();
  // The grid says that the catalogue is empty once the answer is in the store
  expect(await screen.findByText(EMPTY_CATALOGUE_TEXT, GRID_ONLY)).toBeDefined();
});

it('opens the plugin of a deep link', async () => {
  renderAt({ url: `/plugin/${PLUGIN_ID}` });

  expect(await screen.findByText(EMPTY_DETAILS_TEXT)).toBeDefined();
  expect(fetchedUrls()).toEqual([expect.stringMatching(new RegExp(`/api/plugin/${PLUGIN_ID}$`))]);
});

it('shows the details of the plugin of a deep link, which load in their own chunk', async () => {
  renderAt({ url: `/plugin/${PLUGIN_ID}`, plugin: { _id: PLUGIN_ID, label: PLUGIN_LABEL } });

  expect(await screen.findByRole('heading', { name: PLUGIN_LABEL })).toBeDefined();
});

it('searches the search, the filters and the page of a deep link', async () => {
  renderAt({ url: '/plugins?q=Gx&in=category&brand=MDA&page=2' });

  expect(await screen.findByRole('heading', { level: 2, name: 'No plugin in a category called “Gx”' })).toBeDefined();
  const { searchParams } = new URL(fetchedUrls().find(isPluginListUrl));
  expect(searchParams.get('filterby[categories]')).toBe('Gx');
  expect(searchParams.getAll('brand')).toEqual(['MDA']);
  expect(searchParams.get('page')).toBe('2');
});

it('opens the sign-in page, which goes back to the page of its next parameter', async () => {
  renderAt({ url: '/signin?next=%2Fcompare' });

  expect(await screen.findByRole('heading', { level: 2, name: 'Sign in' })).toBeDefined();
  expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/signin?next=%2Fcompare');
});

it('redirects the root to the plugins', async () => {
  renderAt({ url: '/' });

  expect(await screen.findByText(EMPTY_CATALOGUE_TEXT, GRID_ONLY)).toBeDefined();
  expect(window.location.pathname).toBe('/plugins');
});

it.each([
  ['an unknown path', '/unknown/path'],
  ['a plugin path without an id', '/plugin']
])('shows the missing page for %s', async (description, url) => {
  renderAt({ url });

  expect(await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeDefined();
  expect(screen.getByText(url).tagName).toBe('CODE');
  expect(window.location.pathname).toBe(url);
});

/**
 * Renders the app at the page of a plugin, whose fetch the API answers with a status.
 *
 * @param {number} status - HTTP status of the answer.
 */
const renderPluginAnswering = (status) => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status }));
  window.history.pushState({}, '', '/plugin/big-muff');

  render(
    <Provider store={setupStore()}>
      <App />
    </Provider>
  );
};

it('shows the missing page for a plugin that the API does not know', async () => {
  renderPluginAnswering(NOT_FOUND_STATUS);

  expect(await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeDefined();
  expect(screen.getByText('/plugin/big-muff').tagName).toBe('CODE');
  expect(document.title).toBe('Page not found - Pedalboards');
});

it('keeps the error message, not the missing page, when the API fails', async () => {
  renderPluginAnswering(SERVER_ERROR_STATUS);

  expect((await screen.findByRole('alert')).textContent).toBe(LOAD_ERROR_TEXT);
  expect(screen.queryByRole('heading', { name: NOT_FOUND_HEADING })).toBeNull();
});

describe('a change of route', () => {
  const headingOf = name => screen.findByRole('heading', { level: 1, name });

  // Finds the link to the details on the card of the list, once the list shows it
  const findDetailsLink = async () => {
    await screen.findByRole('link', { name: PLUGIN_LABEL });
    const isDetailsLink = link => link.getAttribute('href') === `/plugin/${PLUGIN_ID}`;

    return screen.getAllByRole('link').find(isDetailsLink);
  };

  const openPluginCard = async () => {
    fireEvent.click(await findDetailsLink());
  };

  it('gives each route its title', async () => {
    renderAt({ url: `/plugin/${PLUGIN_ID}`, plugin: PLUGIN });

    await headingOf(PLUGIN_LABEL);
    expect(document.title).toBe(`${PLUGIN_LABEL} - Pedalboards`);

    fireEvent.click(getNavLink('Catalogue'));

    await headingOf(CATALOGUE_HEADING);
    expect(document.title).toBe('Plugins - Pedalboards');
  });

  it('focuses the label of the plugin a card opens, through its loading headings', async () => {
    renderAt({ url: '/plugins', plugin: PLUGIN, list: PLUGIN_LIST });

    await openPluginCard();

    const heading = await headingOf(PLUGIN_LABEL);
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('focuses the heading of the list from the link of the header, which keeps no focus', async () => {
    renderAt({ url: `/plugin/${PLUGIN_ID}`, plugin: PLUGIN });
    const link = getNavLink('Catalogue');
    link.focus();

    fireEvent.click(link);

    expect(document.activeElement).toBe(await headingOf(CATALOGUE_HEADING));
  });

  it('opens the compare page from the link of the header, titled and focused', async () => {
    renderAt({ url: '/plugins' });

    fireEvent.click(screen.getByRole('link', { name: 'Compare' }));

    const heading = await headingOf('Compare plugins');
    expect(document.title).toBe('Compare plugins - Pedalboards');
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.getByRole('link', { name: 'Compare' }).getAttribute('aria-current')).toBe('page');
  });

  it('opens the pedalboard from the link of the header, titled and focused', async () => {
    renderAt({ url: '/plugins' });

    fireEvent.click(getNavLink('My pedalboard'));

    const heading = await headingOf('My pedalboard');
    expect(document.title).toBe('My pedalboard - Pedalboards');
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(getNavLink('My pedalboard').getAttribute('aria-current')).toBe('page');
  });

  it('compares the plugins of a shared link', async () => {
    renderAt({ url: `/compare?ids=${PLUGIN_ID}`, list: PLUGIN_LIST });

    expect(await screen.findByRole('columnheader', { name: PLUGIN_LABEL })).toBeDefined();
    const { searchParams } = new URL(fetchedUrls().find(isPluginListUrl));
    expect(searchParams.getAll('id')).toEqual([PLUGIN_ID]);
  });

  it('gives the focus back to the card that the Back button returns to', async () => {
    renderAt({ url: '/plugins', plugin: PLUGIN, list: PLUGIN_LIST });
    await openPluginCard();
    await headingOf(PLUGIN_LABEL);

    act(() => window.history.back());

    const detailsLink = await findDetailsLink();
    await waitFor(() => expect(document.activeElement).toBe(detailsLink));
  });

  it('leaves the focus of the browser after the redirect of the first address', async () => {
    renderAt({ url: '/' });

    await headingOf(CATALOGUE_HEADING);

    expect(document.activeElement).toBe(document.body);
  });

  it('moves nothing when the search changes the address of the list', async () => {
    renderAt({ url: '/plugins?page=1', list: PLUGIN_LIST });
    await screen.findByRole('link', { name: PLUGIN_LABEL });

    // Async, so that the fetch of the new search ends inside act
    await act(async () => {
      window.history.pushState({}, '', '/plugins?brand=MDA');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(document.activeElement).toBe(document.body);
  });
});
