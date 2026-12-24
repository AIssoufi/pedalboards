// Dependencies
import {
  act, fireEvent, render, screen, waitFor
} from '@testing-library/react';
import { Provider } from 'react-redux';

// Stub
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

// Store
import setupStore from '../../redux/store';

// Components
import PedalboardDetails from './index';

// Test utils
import { jsonResponse } from '../../test-utils/fetch';
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';

// Constants
import { RETRY_TEXT } from '../../components/load-error/constants';
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';
import { LOADING_STATUS_TEXT } from './constants';

// Stands for the reload of the page, which jsdom does not do
const { reloadPage } = vi.hoisted(() => ({ reloadPage: vi.fn() }));

vi.mock('../../utils/reload-page', () => ({ reloadPage }));

const LOADER_TEXT = 'Loading...';
const EMPTY_STATE_TEXT = 'No data available';
const ERROR_TEXT = 'Could not load this plugin. Check your connection and try again.';
const NOT_FOUND_HEADING = 'This page isn\'t plugged in.';
const LIST_LINK_NAME = 'Back to the catalogue';
const LIST_PAGE_TEXT = 'The list of plugins';
const NOT_FOUND_STATUS = 404;
const SERVER_ERROR_STATUS = 500;

/**
 * Answers each fetch with the plugin that `getPlugin` gives for its URL.
 *
 * @param {Function} getPlugin - Gives the plugin of a URL, or `undefined` for no plugin.
 */
const mockFetch = getPlugin => vi.spyOn(window, 'fetch')
  .mockImplementation(url => Promise.resolve(jsonResponse({ body: { data: getPlugin(String(url)) } })));

/**
 * Holds each fetch until the test answers it with the plugin of its id.
 *
 * @returns {Object} A function by plugin id, which answers the fetch of that id, with the extra
 *   fields it receives.
 */
const holdFetch = () => {
  const answerById = {};
  vi.spyOn(window, 'fetch').mockImplementation(url => new Promise((resolve) => {
    const id = String(url).split('/').pop();
    answerById[id] = fields => resolve(jsonResponse({
      body: { data: { uri: `https://plugin/${id}`, ...fields } }
    }));
  }));
  return answerById;
};

afterEach(() => {
  vi.restoreAllMocks();
  reloadPage.mockClear();
});

// Renders an element in a store of its own, which the page reads its favourites and comparison from
const renderInStore = element => render(<Provider store={setupStore()}>{element}</Provider>);

/**
 * Renders the page in a router started at a URL. Its `/plugin` route has no id parameter.
 *
 * @param {string} url - URL the router starts at, such as '/plugin/2'.
 * @returns {Object} The router, whose `navigate` changes the URL.
 */
const renderAt = (url) => {
  const router = createMemoryRouter(
    [
      { path: '/plugin/:id', element: <PedalboardDetails /> },
      { path: '/plugin', element: <PedalboardDetails /> },
      { path: '/plugins', element: <p>{LIST_PAGE_TEXT}</p> }
    ],
    { initialEntries: [url] }
  );
  renderInStore(<RouterProvider router={router} />);
  return router;
};

// Presses the button of a failure
const retry = () => fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }));

// Goes to another URL, inside act since the page renders again
const navigate = async ({ router, url }) => {
  await act(() => router.navigate(url));
};

// Texts of the top level headings of the page, hidden ones included
const readPageTitles = () => screen.queryAllByRole('heading', { level: 1 })
  .map(heading => heading.textContent);

/**
 * Renders the page at '/plugin/2' with a chunk of its details that fails, as after a deploy that
 * removed it: the page loads again, so that its lazy import meets the failing module. Fetches are
 * left to the test.
 *
 * @returns {Promise<Object>} The router of the page.
 */
const renderWithFailingDetails = async () => {
  // React reports the error that the boundary catches
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.doMock('../../components/pedalboard-details', () => {
    throw new TypeError('Failed to fetch dynamically imported module');
  });
  onTestFinished(() => {
    vi.doUnmock('../../components/pedalboard-details');
  });
  vi.resetModules();
  const { default: PageWithFailingDetails } = await import('./index');
  // The modules load again, so the page reads the context of their own react-redux
  const { Provider: FreshProvider } = await import('react-redux');
  const { default: setupFreshStore } = await import('../../redux/store');
  const router = createMemoryRouter(
    [{ path: '/plugin/:id', element: <PageWithFailingDetails /> }],
    { initialEntries: ['/plugin/2'] }
  );
  render(<FreshProvider store={setupFreshStore()}><RouterProvider router={router} /></FreshProvider>);

  return router;
};

/**
 * Renders the page at '/plugin/2' with the chunk of its details held: the page loads again, so
 * that its lazy import meets the held module, and shows the loader of its fallback meanwhile.
 * Fetches are left to the test.
 *
 * @returns {Promise<Object>} The container of the render, and `releaseDetails`, which loads the
 *   real details in the chunk and resolves once the page has rendered them.
 */
const renderWithHeldDetails = async () => {
  let resolveChunk;
  const heldChunk = new Promise((resolve) => {
    resolveChunk = resolve;
  });
  vi.doMock('../../components/pedalboard-details', () => heldChunk);
  onTestFinished(() => {
    vi.doUnmock('../../components/pedalboard-details');
  });
  vi.resetModules();
  const { default: PageWithHeldDetails } = await import('./index');
  // The modules load again, so the page reads the context of their own react-redux
  const { Provider: FreshProvider } = await import('react-redux');
  const { default: setupFreshStore } = await import('../../redux/store');
  const router = createMemoryRouter(
    [{ path: '/plugin/:id', element: <PageWithHeldDetails /> }],
    { initialEntries: ['/plugin/2'] }
  );

  const { container } = render(
    <FreshProvider store={setupFreshStore()}>
      <RouterProvider router={router} />
    </FreshProvider>
  );
  const releaseDetails = async () => {
    const details = await vi.importActual('../../components/pedalboard-details');
    await act(async () => {
      resolveChunk(details);
      await heldChunk;
    });
  };
  return { container, releaseDetails };
};

describe('the title of the page', () => {
  it('names the page generically while the plugin loads', async () => {
    holdFetch();
    renderAt('/plugin/2');

    expect(await screen.findByText(LOADER_TEXT)).toBeDefined();
    expect(readPageTitles()).toEqual(['Plugin']);
  });

  it('names the page generically when the plugin fails to load', async () => {
    vi.spyOn(window, 'fetch').mockImplementation(() => Promise.reject(new TypeError('offline')));
    renderAt('/plugin/2');

    expect(await screen.findByRole('alert')).toBeDefined();
    expect(readPageTitles()).toEqual(['Plugin']);
  });

  it('names the page generically when there is no plugin', async () => {
    mockFetch(() => undefined);
    renderAt('/plugin/2');

    expect(await screen.findByText(EMPTY_STATE_TEXT)).toBeDefined();
    expect(readPageTitles()).toEqual(['Plugin']);
  });

  it.each([
    ['has no label', {}],
    ['has an empty label', { label: '' }],
    ['has a null label', { label: null }],
    ['has a label made only of spaces', { label: '   ' }]
  ])('leaves the name as the only title when the plugin %s', async (description, labelField) => {
    mockFetch(() => ({ uri: 'https://plugin/2', name: 'Zebra Drive', ...labelField }));
    renderAt('/plugin/2');

    expect(await screen.findByText('https://plugin/2')).toBeDefined();
    expect(readPageTitles()).toEqual(['Zebra Drive']);
  });

  it('leaves the generic title of a plugin as the only one without a label nor a name', async () => {
    mockFetch(() => ({ uri: 'https://plugin/2' }));
    renderAt('/plugin/2');

    expect(await screen.findByText('https://plugin/2')).toBeDefined();
    expect(readPageTitles()).toEqual(['Unnamed plugin']);
  });

  it('leaves the label of the loaded plugin as the only title', async () => {
    mockFetch(() => ({ uri: 'https://plugin/2', label: 'abGate' }));
    renderAt('/plugin/2');

    expect(await screen.findByText('https://plugin/2')).toBeDefined();
    expect(readPageTitles()).toEqual(['abGate']);
  });
});

it('renders without crashing', async () => {
  // The page fetches the plugin: an answer keeps its promise from failing after the test
  mockFetch(() => undefined);
  renderAt('/plugin/2');

  // An answer without a plugin leaves the page with its empty state
  expect(await screen.findByText(EMPTY_STATE_TEXT)).toBeDefined();
});

it('shows the loader, then the plugin of the id of its route', async () => {
  mockFetch(url => (url.endsWith('/plugin/2') ? { uri: 'https://plugin/2' } : undefined));
  renderAt('/plugin/2');

  expect(screen.getByText(LOADER_TEXT)).toBeDefined();
  expect(await screen.findByText('https://plugin/2')).toBeDefined();
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
});

it('fetches the plugin of a new id and shows the loader until it answers', async () => {
  const answerById = holdFetch();
  const router = renderAt('/plugin/2');
  answerById['2']();
  expect(await screen.findByText('https://plugin/2')).toBeDefined();

  await navigate({ router, url: '/plugin/3' });

  expect(screen.getByText(LOADER_TEXT)).toBeDefined();
  // The chunk of the details is loaded by now, so this loader is the one of the fetch
  expect(readPageTitles()).toEqual(['Plugin']);
  answerById['3']();
  expect(await screen.findByText('https://plugin/3')).toBeDefined();
  expect(window.fetch).toHaveBeenCalledTimes(2);
});

it.each([
  ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS }))],
  ['the API answers a status written as a string', () => Promise.resolve({ ok: false, status: '404' })],
  ['the API answers without a status', () => Promise.resolve({ ok: false })],
  ['the API answers a body that is not JSON', () => Promise.resolve({
    ok: true, status: 200, json: () => Promise.reject(new SyntaxError('Unexpected token'))
  })]
])('shows the retry message when %s', async (description, answer) => {
  vi.spyOn(window, 'fetch').mockImplementation(answer);
  renderAt('/plugin/2');

  expect((await screen.findByRole('alert')).textContent).toBe(ERROR_TEXT);
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  expect(screen.queryByText(EMPTY_STATE_TEXT)).toBeNull();
});

it('shows the missing page, with a link to the list, when the API knows no such id', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: NOT_FOUND_STATUS }));
  const router = renderAt('/plugin/does-not-exist');

  expect(await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeDefined();
  expect(screen.getByText('/plugin/does-not-exist').tagName).toBe('CODE');
  expect(screen.queryByRole('button', { name: RETRY_TEXT })).toBeNull();
  expect(screen.queryByText(ERROR_TEXT)).toBeNull();
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  expect(readPageTitles()).toEqual([NOT_FOUND_HEADING]);

  await act(() => fireEvent.click(screen.getByRole('link', { name: LIST_LINK_NAME })));

  expect(router.state.location.pathname).toBe('/plugins');
  expect(screen.getByText(LIST_PAGE_TEXT)).toBeDefined();
});

it('shows the plugin of a new id after a not-found answer', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValueOnce(jsonResponse({ status: NOT_FOUND_STATUS }));
  mockFetch(url => ({ uri: `https://plugin/${url.split('/').pop()}` }));
  const router = renderAt('/plugin/2');
  expect(await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeDefined();

  await navigate({ router, url: '/plugin/3' });

  expect(await screen.findByText('https://plugin/3')).toBeDefined();
  expect(screen.queryByRole('heading', { name: NOT_FOUND_HEADING })).toBeNull();
});

it('shows the plugin of a new id after an error', async () => {
  vi.spyOn(window, 'fetch').mockImplementationOnce(() => Promise.reject(new TypeError('offline')));
  mockFetch(url => ({ uri: `https://plugin/${url.split('/').pop()}` }));
  const router = renderAt('/plugin/2');
  expect(await screen.findByRole('alert')).toBeDefined();

  await navigate({ router, url: '/plugin/3' });

  expect(await screen.findByText('https://plugin/3')).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
});

it.each([
  ['outside a router', () => renderInStore(<PedalboardDetails />)],
  ['on a route without an id', () => renderAt('/plugin')]
])('renders its empty state %s, without fetching', async (description, renderPage) => {
  mockFetch(() => undefined);

  renderPage();

  expect(await screen.findByText(EMPTY_STATE_TEXT)).toBeDefined();
  expect(readPageTitles()).toEqual(['Plugin']);
  expect(window.fetch).not.toHaveBeenCalled();
});

it('ignores the late answer of a previous id', async () => {
  const answerById = holdFetch();
  const router = renderAt('/plugin/2');
  await navigate({ router, url: '/plugin/3' });

  answerById['3']();
  expect(await screen.findByText('https://plugin/3')).toBeDefined();
  answerById['2']();

  // The answer for id 2 settles, then leaves the plugin of id 3 on the page
  await new Promise((resolve) => { setTimeout(resolve); });
  expect(screen.getByText('https://plugin/3')).toBeDefined();
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
});

it('shows its empty state when the route loses its id', async () => {
  mockFetch(url => ({ uri: `https://plugin/${url.split('/').pop()}` }));
  const router = renderAt('/plugin/2');
  expect(await screen.findByText('https://plugin/2')).toBeDefined();

  await navigate({ router, url: '/plugin' });

  expect(screen.getByText(EMPTY_STATE_TEXT)).toBeDefined();
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  expect(window.fetch).toHaveBeenCalledTimes(1);
});

it('shows an error message, not a blank app, when the details fail to load', async () => {
  mockFetch(() => ({ uri: 'https://plugin/2' }));
  await renderWithFailingDetails();

  expect((await screen.findByRole('alert')).textContent).toBe(ERROR_TEXT);
  expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  expect(readPageTitles()).toEqual(['Plugin']);
});

it('reloads the page to try again when the details fail to load', async () => {
  mockFetch(() => ({ uri: 'https://plugin/2' }));
  await renderWithFailingDetails();
  await screen.findByRole('alert');
  expect(reloadPage).not.toHaveBeenCalled();

  retry();

  expect(reloadPage).toHaveBeenCalledTimes(1);
  expect(window.fetch).toHaveBeenCalledTimes(1);
});

it('reloads the page to try again when the details, then the plugin of a next id, fail to load', async () => {
  mockFetch(() => ({ uri: 'https://plugin/2' }));
  const router = await renderWithFailingDetails();
  await screen.findByRole('alert');
  window.fetch.mockRejectedValue(new TypeError('offline'));

  await navigate({ router, url: '/plugin/3' });
  await waitFor(() => expect(window.fetch).toHaveBeenCalledTimes(2));
  expect((await screen.findByRole('alert')).textContent).toBe(ERROR_TEXT);
  retry();

  expect(reloadPage).toHaveBeenCalledTimes(1);
  expect(window.fetch).toHaveBeenCalledTimes(2);
});

describe('trying again after a failure', () => {
  const failOnce = () => vi.spyOn(window, 'fetch').mockImplementationOnce(() => Promise.reject(new TypeError('offline')));

  it('fetches the plugin again, whose title takes the focus', async () => {
    failOnce();
    mockFetch(() => ({ uri: 'https://plugin/2', label: 'Big Muff' }));
    renderAt('/plugin/2');
    await screen.findByRole('alert');

    retry();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(LOADER_TEXT)).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Plugin' }));

    const title = await screen.findByRole('heading', { level: 1, name: 'Big Muff' });
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(screen.queryByRole('button', { name: RETRY_TEXT })).toBeNull();
    expect(window.fetch.mock.calls.filter(([url]) => String(url).endsWith('/2'))).toHaveLength(2);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it('shows the same message after another failure, the focus staying on the title', async () => {
    vi.spyOn(window, 'fetch').mockImplementation(() => Promise.reject(new TypeError('offline')));
    renderAt('/plugin/2');
    await screen.findByRole('alert');

    retry();
    expect(screen.queryByRole('alert')).toBeNull();

    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_TEXT);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Plugin' })));
    expect(window.fetch).toHaveBeenCalledTimes(2);
  });

  it('shows the missing page, without the button, when the API then knows no such id', async () => {
    failOnce();
    window.fetch.mockResolvedValue(jsonResponse({ status: NOT_FOUND_STATUS }));
    renderAt('/plugin/2');
    await screen.findByRole('alert');

    retry();

    const title = await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING });
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(screen.queryByRole('button', { name: RETRY_TEXT })).toBeNull();
  });
});

describe('the loader', () => {
  // Class of the box of the error and the empty state
  const STATE_BOX_SELECTOR = '.details-state';

  // Place of the details while they load, which holds the loader
  const LOADING_PLACE_SELECTOR = '.pedalboard-details-loading';

  // What the page shows below its status region, the visually hidden title included
  const readDetailsMarkup = container => container.querySelector('.details-container').innerHTML;

  it('takes the place of the details, without a box, while the chunk of the details loads', async () => {
    holdFetch();
    const { container } = await renderWithHeldDetails();

    const loaderText = await screen.findByText(LOADER_TEXT);

    expect(loaderText.closest(LOADING_PLACE_SELECTOR)).not.toBeNull();
    expect(container.querySelector(STATE_BOX_SELECTOR)).toBeNull();
    expect(readPageTitles()).toEqual(['Plugin']);
  });

  it('stays where it is when the chunk of the details arrives before the plugin', async () => {
    const answerById = holdFetch();
    const { container, releaseDetails } = await renderWithHeldDetails();
    const chunkLoaderText = await screen.findByText(LOADER_TEXT);
    const chunkMarkup = readDetailsMarkup(container);

    await releaseDetails();

    // Another loader, the one of the details, in the very same markup
    const fetchLoaderText = screen.getByText(LOADER_TEXT);
    expect(fetchLoaderText).not.toBe(chunkLoaderText);
    expect(readDetailsMarkup(container)).toBe(chunkMarkup);
    answerById['2']({ label: 'abGate' });
    expect(await screen.findByRole('heading', { level: 1, name: 'abGate' })).toBeDefined();
    expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  });

  it('stays where it is when the plugin arrives before the chunk of the details', async () => {
    const answerById = holdFetch();
    const { releaseDetails } = await renderWithHeldDetails();
    await screen.findByText(LOADER_TEXT);

    answerById['2']({ label: 'abGate' });
    // The tab names the plugin once the page has its answer
    await waitFor(() => expect(document.title).toBe('abGate - Pedalboards'));

    expect(screen.getByText(LOADER_TEXT).closest(LOADING_PLACE_SELECTOR)).not.toBeNull();
    await releaseDetails();
    expect(await screen.findByRole('heading', { level: 1, name: 'abGate' })).toBeDefined();
    expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  });

  it('takes the place of the details, without a box, while the plugin is fetched', async () => {
    holdFetch();
    renderAt('/plugin/2');

    expect(screen.getByText(LOADER_TEXT).closest(LOADING_PLACE_SELECTOR)).not.toBeNull();
    expect(document.querySelector(STATE_BOX_SELECTOR)).toBeNull();
  });

  it.each([
    ['the error', () => vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('offline')), () => screen.findByRole('alert')],
    ['the empty state', () => mockFetch(() => undefined), () => screen.findByText(EMPTY_STATE_TEXT)]
  ])('leaves the box to %s', async (description, answer, findState) => {
    answer();
    renderAt('/plugin/2');

    const state = await findState();

    expect(state.closest(STATE_BOX_SELECTOR)).not.toBeNull();
    expect(screen.queryByText(LOADER_TEXT)).toBeNull();
  });
});

describe('the status region', () => {
  // Fails each fetch when the test says so, as a lost connection would
  const holdFailingFetch = () => {
    const failures = [];
    vi.spyOn(window, 'fetch').mockImplementation(() => new Promise((resolve, reject) => {
      failures.push(() => reject(new TypeError('offline')));
    }));
    return () => failures.forEach(fail => fail());
  };

  // The only status of the page, which throws when there are several
  const getStatusRegion = () => screen.getByRole('status');

  // Waits until the region reads the waiting, once it has settled in the page
  const waitForLoadingStatus = async (region) => {
    await waitFor(() => expect(region.textContent).toBe(LOADING_STATUS_TEXT));
  };

  it('is in the page, empty, when the request of the plugin starts', () => {
    const regionTexts = [];
    vi.spyOn(window, 'fetch').mockImplementation(() => {
      regionTexts.push(screen.queryAllByRole('status').map(region => region.textContent));
      return new Promise(() => {});
    });

    renderAt('/plugin/2');

    expect(regionTexts).toEqual([['']]);
  });

  it('reads the waiting while the plugin loads, as the only status of the page', async () => {
    holdFetch();
    renderAt('/plugin/2');
    const region = getStatusRegion();

    await waitForLoadingStatus(region);

    expect(screen.getByText(LOADER_TEXT)).toBeDefined();
    expect(screen.getAllByRole('status')).toEqual([region]);
    expect(region.className).toBe('visually-hidden');
  });

  it('stays the only status while the chunk of the details loads', async () => {
    holdFetch();
    await renderWithHeldDetails();
    const region = getStatusRegion();
    await waitForLoadingStatus(region);

    expect(screen.getByText(LOADER_TEXT)).toBeDefined();
    expect(screen.getAllByRole('status')).toEqual([region]);
  });

  it('reads nothing once the plugin has loaded, in the same region', async () => {
    const answerById = holdFetch();
    renderAt('/plugin/2');
    const region = getStatusRegion();
    await waitForLoadingStatus(region);

    answerById['2']({ label: 'abGate' });

    expect(await screen.findByRole('heading', { level: 1, name: 'abGate' })).toBeDefined();
    expect(getStatusRegion()).toBe(region);
    expect(region.textContent).toBe('');
  });

  it('reads nothing when the plugin fails to load, leaving the failure to the alert', async () => {
    const failFetches = holdFailingFetch();
    renderAt('/plugin/2');
    const region = getStatusRegion();
    await waitForLoadingStatus(region);

    failFetches();

    expect((await screen.findByRole('alert')).textContent).toBe(ERROR_TEXT);
    expect(getStatusRegion()).toBe(region);
    expect(region.textContent).toBe('');
  });

  it('reads nothing when the answer holds no plugin', async () => {
    mockFetch(() => undefined);
    renderAt('/plugin/2');
    const region = getStatusRegion();

    expect(await screen.findByText(EMPTY_STATE_TEXT)).toBeDefined();
    await waitPastLiveRegionSettling();
    expect(region.textContent).toBe('');
  });

  it('reads nothing on a route without an id, which fetches nothing', async () => {
    mockFetch(() => undefined);
    renderAt('/plugin');
    const region = getStatusRegion();

    await waitPastLiveRegionSettling();

    expect(region.textContent).toBe('');
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('reads the waiting again, in the same region, for the plugin of a new id', async () => {
    const answerById = holdFetch();
    const router = renderAt('/plugin/2');
    const region = getStatusRegion();
    answerById['2']();
    expect(await screen.findByText('https://plugin/2')).toBeDefined();
    await waitPastLiveRegionSettling();
    expect(region.textContent).toBe('');

    await navigate({ router, url: '/plugin/3' });

    expect(getStatusRegion()).toBe(region);
    expect(region.textContent).toBe(LOADING_STATUS_TEXT);
    answerById['3']();
    expect(await screen.findByText('https://plugin/3')).toBeDefined();
    expect(region.textContent).toBe('');
  });

  it('stays in the page beside the missing page, for the next plugin of the route', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValueOnce(jsonResponse({ status: NOT_FOUND_STATUS }));
    const answerById = holdFetch();
    const router = renderAt('/plugin/does-not-exist');
    const region = getStatusRegion();
    await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING });
    await waitPastLiveRegionSettling();
    expect(getStatusRegion()).toBe(region);
    expect(region.textContent).toBe('');

    await navigate({ router, url: '/plugin/3' });

    expect(getStatusRegion()).toBe(region);
    expect(region.textContent).toBe(LOADING_STATUS_TEXT);
    answerById['3']();
    expect(await screen.findByText('https://plugin/3')).toBeDefined();
  });
});

describe('the title of the tab', () => {
  it('names the plugin once it has loaded', async () => {
    mockFetch(() => ({ uri: 'https://plugin/2', label: 'abGate' }));
    renderAt('/plugin/2');

    expect(await screen.findByRole('heading', { name: 'abGate' })).toBeDefined();
    expect(document.title).toBe('abGate - Pedalboards');
  });

  it('names the page while the plugin loads', async () => {
    holdFetch();
    renderAt('/plugin/2');

    expect(await screen.findByText(LOADER_TEXT)).toBeDefined();
    expect(document.title).toBe('Plugin - Pedalboards');
  });

  it('names the page when the plugin fails to load', async () => {
    vi.spyOn(window, 'fetch').mockImplementation(() => Promise.reject(new TypeError('offline')));
    renderAt('/plugin/2');

    expect(await screen.findByRole('alert')).toBeDefined();
    expect(document.title).toBe('Plugin - Pedalboards');
  });

  it('names the page when the API knows no such plugin', async () => {
    vi.spyOn(window, 'fetch').mockImplementation(() => Promise.resolve(jsonResponse({
      body: {},
      status: NOT_FOUND_STATUS
    })));
    renderAt('/plugin/2');

    expect(await screen.findByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeDefined();
    expect(document.title).toBe('Page not found - Pedalboards');
  });

  it('names the page on a route without an id', async () => {
    renderAt('/plugin');

    expect(await screen.findByText(EMPTY_STATE_TEXT)).toBeDefined();
    expect(document.title).toBe('Plugin - Pedalboards');
  });

  it.each([
    ['no label', {}],
    ['an empty label', { label: '' }],
    ['a null label', { label: null }],
    ['a label made only of spaces', { label: '   ' }],
    ['a label that is no text', { label: 42 }]
  ])('names a plugin with %s by its name', async (description, labelField) => {
    mockFetch(() => ({ uri: 'https://plugin/2', name: 'Zebra Drive', ...labelField }));
    renderAt('/plugin/2');

    expect(await screen.findByRole('heading', { name: 'Zebra Drive' })).toBeDefined();
    expect(document.title).toBe('Zebra Drive - Pedalboards');
  });

  it('names a plugin without a label nor a name generically', async () => {
    mockFetch(() => ({ uri: 'https://plugin/2' }));
    renderAt('/plugin/2');

    expect(await screen.findByRole('heading', { name: 'Unnamed plugin' })).toBeDefined();
    expect(document.title).toBe('Unnamed plugin - Pedalboards');
  });

  it('follows the plugin of a new id, with the page name while it loads', async () => {
    const answerById = holdFetch();
    const router = renderAt('/plugin/1');
    await act(async () => {
      answerById[1]({ label: 'abGate' });
    });
    await screen.findByRole('heading', { name: 'abGate' });
    expect(document.title).toBe('abGate - Pedalboards');

    await navigate({ router, url: '/plugin/2' });

    expect(document.title).toBe('Plugin - Pedalboards');
  });
});

describe('the canonical link', () => {
  // Addresses of the canonical links of the head, which should hold one
  const readCanonicalUrls = () => [...document.head.querySelectorAll('link[rel="canonical"]')]
    .map(link => link.href);

  it('names the plugin of the route while it loads', () => {
    holdFetch();
    renderAt('/plugin/abgate');

    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugin/abgate']);
  });

  it('keeps the plugin of the route once it has loaded', async () => {
    mockFetch(() => ({ uri: 'https://plugin/2', label: 'abGate' }));
    renderAt('/plugin/abgate');

    await screen.findByRole('heading', { name: 'abGate' });
    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugin/abgate']);
  });

  it('leaves out the query string and the hash of the route', () => {
    holdFetch();
    renderAt('/plugin/abgate?ref=mail#top');

    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugin/abgate']);
  });

  it('encodes an id as the links of the site do', () => {
    holdFetch();
    renderAt('/plugin/a%2Fb%3Fc');

    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugin/a%2Fb%3Fc']);
  });

  it('follows a new id, with one link', async () => {
    holdFetch();
    const router = renderAt('/plugin/1');

    await navigate({ router, url: '/plugin/2' });

    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugin/2']);
  });

  it('leaves the head when the page does', async () => {
    holdFetch();
    const router = renderAt('/plugin/1');

    await navigate({ router, url: '/plugins' });

    expect(readCanonicalUrls()).toEqual([]);
  });

  it('names the list on a route without an id, which shows no plugin', () => {
    renderAt('/plugin');

    expect(readCanonicalUrls()).toEqual(['https://pedalboards.issoufi.fr/plugins']);
  });
});

it.each([
  ['a loading plugin', () => holdFetch(), 'Plugin'],
  ['a loaded plugin', () => mockFetch(() => ({ uri: 'https://plugin/2', label: 'abGate' })), 'abGate'],
  ['a loaded plugin without a label', () => mockFetch(() => ({ uri: 'https://plugin/2', name: 'Zebra Drive' })), 'Zebra Drive']
])('makes the heading of %s focusable by a script only', async (description, mockApi, name) => {
  mockApi();
  renderAt('/plugin/2');

  expect((await screen.findByRole('heading', { name })).getAttribute('tabindex')).toBe('-1');
});

describe('the actions and the plugins that pair well', () => {
  const AUTOFILTER = {
    _id: 'c-autofilter', label: 'AutoFilter', categories: ['Filter'], uri: 'https://plugin/c-autofilter'
  };
  const FILTERS = [
    AUTOFILTER,
    {
      _id: 'highpassfilter', label: 'HighPassFilter', brand: 'Guitarix', categories: ['Filter']
    }
  ];

  // Answers the plugin at /api/plugin/:id and the plugins of its category at /api/plugins
  const mockApi = () => vi.spyOn(window, 'fetch').mockImplementation(url => Promise.resolve(jsonResponse({
    body: { data: String(url).includes('/api/plugins') ? FILTERS : AUTOFILTER }
  })));

  it('shows the others of its first category', async () => {
    mockApi();
    renderAt('/plugin/c-autofilter');

    const section = await screen.findByRole('region', { name: 'Pairs well with' });
    expect(section.querySelectorAll('.related-plugin')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'HighPassFilter Guitarix, Filter' }).getAttribute('href')).toBe('/plugin/highpassfilter');
  });

  it('keeps the plugin among the favourites and in the comparison', async () => {
    mockApi();
    renderAt('/plugin/c-autofilter');
    const favourite = await screen.findByRole('button', { name: 'Favourite' });
    const compare = screen.getByRole('button', { name: 'Compare' });

    fireEvent.click(favourite);
    fireEvent.click(compare);

    expect(favourite.getAttribute('aria-pressed')).toBe('true');
    expect(compare.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(favourite);
    expect(favourite.getAttribute('aria-pressed')).toBe('false');
  });

  it('puts the plugin on the pedalboard, from its first button', async () => {
    mockApi();
    renderAt('/plugin/c-autofilter');
    const button = await screen.findByRole('button', { name: 'Add to my pedalboard', pressed: false });

    expect(button.parentElement.querySelector('button')).toBe(button);

    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'On your board', pressed: true })).toBe(button);
    expect(JSON.parse(window.localStorage.getItem(BOARD_STORAGE_KEY)).pedals).toEqual([{ id: 'c-autofilter', isOn: true }]);
  });
});
