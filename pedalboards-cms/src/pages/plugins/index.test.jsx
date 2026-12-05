// Dependencies
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import Plugins from './index';

const GATE = {
  _id: 'abgate', name: 'Gate', brand: 'AB', categories: ['Gate']
};

const AUTOFILTER = {
  _id: 'c-autofilter',
  name: 'C* AutoFilter',
  label: 'AutoFilter',
  brand: 'CAPS',
  categories: ['Filter']
};

const FACETS_ANSWER = {
  data: {
    brands: [{ name: 'AB', count: 1 }, { name: 'CAPS', count: 20 }],
    categories: [
      { name: 'Gate', count: 1 }, { name: 'Filter', count: 2 }, { name: 'Reverb', count: 4 }
    ]
  }
};

// Every plugin, two a page on three pages
const getPluginsOnThreePages = ({ page }) => Promise.resolve({
  data: [GATE, AUTOFILTER], count: 25, currentPage: page, numberPages: 3
});

// The plugins that a search finds, on one page
const findAutoFilter = ({ page }) => Promise.resolve({
  data: [AUTOFILTER], count: 1, currentPage: page, numberPages: 1
});

// The method and the path of the request of the list, as the request helper gives them
const PLUGINS_LINE = { method: 'GET', path: '/api/plugins' };

// A gateway that says the API is down
const UNAVAILABLE = Object.assign(new Error('The request failed (503)'), {
  status: 503, requestLine: PLUGINS_LINE
});

// A request that never reached the API
const NO_ANSWER = Object.assign(new Error('The plugin service is not responding'), {
  isNetworkError: true, requestLine: PLUGINS_LINE
});

const NO_PLUGIN_ANSWER = {
  data: [], count: 0, currentPage: 1, numberPages: 0
};

const ROUTES = [
  { path: '/plugins', element: <Plugins /> },
  { path: '/plugins/new', element: <p>Form</p> }
];

// Renders the page at an address, and gives the address that the router shows
const renderPluginsAt = async (initialEntry = '/plugins') => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [initialEntry] });
  const view = render(<RouterProvider router={router} />);
  const readAddress = () => `${router.state.location.pathname}${router.state.location.search}`;
  await flushPromises();

  return { ...view, router, readAddress };
};

const readRowTitles = () => screen.queryAllByRole('rowheader').map(
  header => header.querySelector('a').textContent
);

const readTiles = container => Array.from(
  container.querySelectorAll('.stat-tile'),
  tile => tile.querySelector('dd').textContent
);

const readSearchField = () => screen.getByRole('searchbox', { name: 'Search the plugins' });

// The count of the list, beside the live region of the toast
const readCountText = () => document.querySelector('.plugin-list-count').textContent;

const typeSearch = async text => {
  fireEvent.change(readSearchField(), { target: { value: text } });
  await flushPromises();
};

describe('Plugins', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'getPlugins').mockImplementation(getPluginsOnThreePages);
    vi.spyOn(PedalboardService, 'findPlugins').mockImplementation(findAutoFilter);
    vi.spyOn(PedalboardService, 'countPlugins').mockResolvedValue({ data: 25 });
    vi.spyOn(PedalboardService, 'getFacets').mockResolvedValue(FACETS_ANSWER);
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('heads the page and links to the form that adds a plugin', async () => {
    const { container } = await renderPluginsAt();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Plugins');
    expect(container.querySelector('.plugins-page-eyebrow').textContent).toBe('Library');
    expect(screen.getAllByRole('link', { name: 'Add a plugin' })[0].getAttribute('href'))
      .toBe('/plugins/new');
  });

  it('counts the catalogue in its tiles, with an API that answers', async () => {
    const { container } = await renderPluginsAt();

    expect(readTiles(container)).toEqual(['25', '2', '3', 'Connected']);
  });

  it('lists the first page of every plugin, with its count and its pagination', async () => {
    await renderPluginsAt();

    expect(screen.getByRole('region', { name: 'Plugin list' })).toBeTruthy();
    expect(readRowTitles()).toEqual(['Gate', 'AutoFilter']);
    expect(readCountText()).toBe('25 plugins');
    expect(screen.getByText('Page 1 of 3')).toBeTruthy();
    expect(PedalboardService.getPlugins).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 10 });
  });

  it('opens the page of a plugin on the site of the environment', async () => {
    await renderPluginsAt();

    expect(screen.getByRole('link', { name: 'View AutoFilter on the site (new tab)' })
      .getAttribute('href')).toBe('http://localhost:3001/plugin/c-autofilter');
  });

  it('searches as the owner types, from the first page, and keeps it in the address', async () => {
    const { readAddress } = await renderPluginsAt('/plugins?page=2');

    await typeSearch('auto');

    expect(readAddress()).toBe('/plugins?q=auto');
    expect(readSearchField().value).toBe('auto');
    expect(PedalboardService.findPlugins.mock.calls.map(([{ searchParams, page }]) => (
      [searchParams.toString(), page]
    ))).toEqual([['label=auto&name=auto&brand=auto&id=auto', 1]]);
    expect(readRowTitles()).toEqual(['AutoFilter']);
    expect(readCountText()).toBe('1 result');
    expect(screen.queryByText(/^Page /)).toBeNull();
  });

  it('shows the search of a reloaded or shared address', async () => {
    await renderPluginsAt('/plugins?q=auto');

    expect(readSearchField().value).toBe('auto');
    expect(readRowTitles()).toEqual(['AutoFilter']);
  });

  it('shows the next page, and Back shows the page before again', async () => {
    const { router, readAddress } = await renderPluginsAt();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await flushPromises();

    expect(readAddress()).toBe('/plugins?page=2');
    expect(screen.getByText('Page 2 of 3')).toBeTruthy();

    await act(() => router.navigate(-1));
    await flushPromises();

    expect(screen.getByText('Page 1 of 3')).toBeTruthy();
  });

  it('gives way to the last page for a page past it', async () => {
    const { readAddress } = await renderPluginsAt('/plugins?page=9');
    await flushPromises();

    expect(readAddress()).toBe('/plugins?page=3');
    expect(screen.getByText('Page 3 of 3')).toBeTruthy();
  });

  it('tells a search that finds nothing, and empties it', async () => {
    PedalboardService.findPlugins.mockResolvedValue(NO_PLUGIN_ANSWER);
    const { readAddress } = await renderPluginsAt('/plugins?q=fuzz');

    expect(screen.getByRole('heading', { name: 'No plugin matches “fuzz”' })).toBeTruthy();
    expect(readCountText()).toBe('0 results');

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await flushPromises();

    expect(readAddress()).toBe('/plugins');
    expect(readSearchField().value).toBe('');
    expect(readRowTitles()).toEqual(['Gate', 'AutoFilter']);
  });

  it('tells an empty catalogue', async () => {
    PedalboardService.getPlugins.mockResolvedValue(NO_PLUGIN_ANSWER);
    await renderPluginsAt();

    expect(screen.getByRole('heading', { name: 'No plugin yet' })).toBeTruthy();
    expect(readCountText()).toBe('0 plugins');
  });

  it('tells an API that cannot be reached, with counts of 0 and no empty state', async () => {
    PedalboardService.getPlugins.mockRejectedValue(UNAVAILABLE);
    PedalboardService.countPlugins.mockRejectedValue(UNAVAILABLE);
    PedalboardService.getFacets.mockRejectedValue(UNAVAILABLE);
    const { container } = await renderPluginsAt();

    const banner = screen.getByRole('alert');

    expect(banner.textContent).toContain('The API is unreachable');
    expect(banner.querySelector('code').textContent).toBe('GET /api/plugins failed, status 503');
    expect(readTiles(container)).toEqual(['0', '0', '0', 'Unreachable']);
    expect(readCountText()).toBe('');
    expect(container.querySelector('.empty-list')).toBeNull();
    expect(container.querySelector('.skeleton-row')).toBeNull();
  });

  it('tries again, then gives the focus to the search once the list loads', async () => {
    PedalboardService.getPlugins.mockRejectedValueOnce(UNAVAILABLE);
    PedalboardService.countPlugins.mockRejectedValueOnce(UNAVAILABLE);
    const { container } = await renderPluginsAt();
    const retryButton = screen.getByRole('button', { name: 'Try again' });
    retryButton.focus();

    fireEvent.click(retryButton);

    expect(retryButton.textContent).toBe('Trying again…');
    expect(document.activeElement).toBe(retryButton);
    expect(container.querySelectorAll('.skeleton-row')).toHaveLength(5);
    expect(readCountText()).toBe('Loading the plugins…');

    await flushPromises();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(readRowTitles()).toEqual(['Gate', 'AutoFilter']);
    expect(readTiles(container)).toEqual(['25', '2', '3', 'Connected']);
    expect(document.activeElement).toBe(readSearchField());
  });

  it('keeps the banner and the focus on "Try again" while the API gives no answer', async () => {
    PedalboardService.getPlugins.mockRejectedValue(NO_ANSWER);
    await renderPluginsAt();
    const retryButton = screen.getByRole('button', { name: 'Try again' });
    retryButton.focus();

    fireEvent.click(retryButton);
    await flushPromises();

    expect(screen.getByRole('alert').querySelector('code').textContent)
      .toBe('GET /api/plugins failed, no answer');
    expect(document.activeElement).toBe(retryButton);
    expect(PedalboardService.getPlugins).toHaveBeenCalledTimes(2);
  });

  it('shows the message of an API that refuses the request, as before', async () => {
    PedalboardService.getPlugins.mockRejectedValue(Object.assign(new Error('page too large'), {
      status: 400, requestLine: PLUGINS_LINE
    }));
    await renderPluginsAt();

    expect(screen.getByRole('alert').textContent).toBe('page too large');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('asks before it deletes a plugin, then loads the page and the counts again', async () => {
    const { container } = await renderPluginsAt();
    PedalboardService.countPlugins.mockResolvedValue({ data: 24 });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Gate' }));

    expect(screen.getByRole('alertdialog', { name: 'Delete Gate?' })).toBeTruthy();
    expect(PedalboardService.deletePlugin).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete plugin' }));
    });
    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'abgate' });
    expect(PedalboardService.getPlugins).toHaveBeenCalledTimes(2);
    expect(readTiles(container)[0]).toBe('24');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('Gate deleted')).toBeTruthy();
    expect(document.activeElement).toBe(readSearchField());
  });

  it('keeps the plugin, and gives the focus back to its delete button', async () => {
    await renderPluginsAt();
    const deleteButton = screen.getByRole('button', { name: 'Delete Gate' });
    deleteButton.focus();

    fireEvent.click(deleteButton);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));

    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(deleteButton);
    expect(PedalboardService.deletePlugin).not.toHaveBeenCalled();
  });

  it('keeps the dialog open with the message of a failed delete', async () => {
    PedalboardService.deletePlugin.mockRejectedValue(new Error('plugin not found'));
    await renderPluginsAt();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Gate' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete plugin' }));
    });
    await flushPromises();

    expect(screen.getByRole('alertdialog').textContent).toContain('plugin not found');
    expect(PedalboardService.getPlugins).toHaveBeenCalledOnce();
  });

  it('shows the toast of a delete made from the form, then dismisses it', async () => {
    await renderPluginsAt({ pathname: '/plugins', state: { savedMessage: 'AutoFilter deleted' } });

    expect(screen.getByText('AutoFilter deleted')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(screen.queryByText('AutoFilter deleted')).toBeNull();
  });

  it('holds the place of the plugins until the first answer, and says it waits', async () => {
    PedalboardService.getPlugins.mockReturnValue(new Promise(() => {}));
    const router = createMemoryRouter(ROUTES, { initialEntries: ['/plugins'] });
    render(<RouterProvider router={router} />);

    expect(readCountText()).toBe('Loading the plugins…');
    expect(document.querySelectorAll('.skeleton-row')).toHaveLength(5);
    expect(screen.getByRole('region', { name: 'Plugin list' }).getAttribute('aria-busy'))
      .toBe('true');
    expect(document.querySelector('.empty-list')).toBeNull();

    // Lets the counts of the tiles answer within the test
    await flushPromises();
  });

  it('logs no error', async () => {
    await renderPluginsAt();

    expect(console.error).not.toHaveBeenCalled();
  });
});
