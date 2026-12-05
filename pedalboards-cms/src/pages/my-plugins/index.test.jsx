// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Constants
import { PAGE_SIZE } from './constants';
import { NEW_PLUGIN_PATH, PLUGINS_PATH } from '../../utils/admin-paths/constants';

// Components
import MyPlugins from './index';

const ALL_PLUGINS = {
  data: [{ _id: 'gate', name: 'Gate' }, { _id: 'reverb', name: 'Reverb' }],
  count: 2,
  currentPage: 1,
  numberPages: 1
};

const FOUND_PLUGINS = {
  data: [{ _id: 'gate', name: 'Gate' }],
  count: 1,
  currentPage: 1,
  numberPages: 1
};

const findPluginsOnTwoPages = ({ page }) => Promise.resolve({
  ...FOUND_PLUGINS, count: 12, currentPage: page, numberPages: 2
});

const getPluginsOnPages = ({ count, numberPages }) => ({ page }) => Promise.resolve({
  ...ALL_PLUGINS, count, currentPage: page, numberPages
});

const getTwoPluginsOnTwoPages = getPluginsOnPages({ count: 2, numberPages: 2 });

const getPluginsOnThreePages = getPluginsOnPages({ count: 25, numberPages: 3 });

const EMPTY_STATE_TEXT = 'You have not added any plugins';

// The page answers at any address: only the search of the address matters to it
const ROUTES = [{ path: '*', element: <MyPlugins /> }];

/**
 * Renders the page with a search in its address, and gives a function that moves it to another
 * search, as a link to a filtered list would, without unmounting the page.
 */
const renderMyPlugins = ({ search = '' } = {}) => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [`${PLUGINS_PATH}${search}`] });
  const view = render(<RouterProvider router={router} />);
  const goToSearch = nextSearch => act(() => router.navigate(`${PLUGINS_PATH}${nextSearch}`));

  return { ...view, goToSearch };
};

const readTitles = container => Array.from(
  container.querySelectorAll('.plugin .title'),
  title => title.textContent
);

const readErrorText = (container) => {
  const error = container.querySelector('[role="alert"]');

  return error && error.textContent;
};

const clickPageButton = ({ container, label }) => {
  const pageButton = Array.from(container.querySelectorAll('.navigation button'))
    .find(button => button.textContent === label);

  act(() => {
    pageButton.click();
  });
};

const clickNavigation = ({ container, selector }) => {
  act(() => {
    container.querySelector(selector).click();
  });
};

const clickFirstDeleteButton = (container) => {
  act(() => {
    container.querySelector('.plugin button').click();
  });
};

const readSearchCalls = () => PedalboardService.findPlugins.mock.calls.map(
  ([{ searchParams, page, pageSize }]) => [searchParams.toString(), page, pageSize]
);

// Arguments of the call that loads a page of every plugin
const buildPageCall = page => [{ page, pageSize: PAGE_SIZE }];

const isPropTypeWarning = ([message]) => String(message).includes('Failed prop type');

const readPropTypeWarnings = () => console.error.mock.calls.filter(isPropTypeWarning);

describe('MyPlugins', () => {
  let view;

  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'getPlugins').mockResolvedValue(ALL_PLUGINS);
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue(FOUND_PLUGINS);
  });

  afterEach(() => {
    if (view) view.unmount();
    view = undefined;
    vi.restoreAllMocks();
  });

  it('lists the plugins that match the search of the address', async () => {
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();

    const [[{ searchParams, page }]] = PedalboardService.findPlugins.mock.calls;

    expect(searchParams.get('name')).toBe('gate');
    expect(page).toBe(1);
    expect(PedalboardService.getPlugins).not.toHaveBeenCalled();
    expect(readTitles(view.container)).toEqual(['Gate']);
  });

  it('leaves the main landmark to the app, which already wraps the page in one', async () => {
    view = renderMyPlugins();
    await flushPromises();

    expect(view.container.querySelector('main')).toBeNull();
  });

  it('shows its title and a link to the form that adds a plugin', async () => {
    view = renderMyPlugins();
    await flushPromises();

    const addLink = view.container.querySelector('header a');

    expect(view.container.querySelector('h1').textContent).toBe('My plugins');
    expect(addLink.textContent).toBe('Add a plugin');
    expect(addLink.getAttribute('href')).toBe(NEW_PLUGIN_PATH);
  });

  it('names each action after its plugin, and the view after its new tab', async () => {
    view = renderMyPlugins();
    await flushPromises();

    const actions = view.container.querySelectorAll('.plugin:first-child .controls > *');

    expect(Array.from(actions, action => action.getAttribute('aria-label')))
      .toEqual(['View Gate (new tab)', 'Edit Gate', 'Delete Gate']);
  });

  it('lists every plugin without a search', async () => {
    view = renderMyPlugins({ search: '' });
    await flushPromises();

    expect(PedalboardService.findPlugins).not.toHaveBeenCalled();
    expect(readTitles(view.container)).toEqual(['Gate', 'Reverb']);
  });

  it('lists every plugin when the search has no parameter', async () => {
    view = renderMyPlugins({ search: '?' });
    await flushPromises();

    expect(PedalboardService.findPlugins).not.toHaveBeenCalled();
    expect(readTitles(view.container)).toEqual(['Gate', 'Reverb']);
  });

  it('shows the empty state when no plugin matches the search', async () => {
    PedalboardService.findPlugins.mockResolvedValue({ data: [], count: 0, numberPages: 0 });
    view = renderMyPlugins({ search: '?name=nothing' });
    await flushPromises();

    expect(readTitles(view.container)).toEqual([]);
    expect(view.container.textContent).toContain(EMPTY_STATE_TEXT);
  });

  it('shows the empty state when the response has no data', async () => {
    PedalboardService.findPlugins.mockResolvedValue({});
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();

    expect(view.container.textContent).toContain(EMPTY_STATE_TEXT);
    expect(readPropTypeWarnings()).toEqual([]);
  });

  it('shows the message of a failed search', async () => {
    PedalboardService.findPlugins.mockRejectedValue(
      new Error('The plugin service is not responding')
    );
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();

    expect(readErrorText(view.container)).toBe('The plugin service is not responding');
    expect(view.container.textContent).toContain(EMPTY_STATE_TEXT);
  });

  it('keeps the list and shows the message of a failed delete', async () => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockRejectedValue(new Error('plugin not found'));
    view = renderMyPlugins({ search: '' });
    await flushPromises();
    clickFirstDeleteButton(view.container);
    await flushPromises();

    expect(readErrorText(view.container)).toBe('plugin not found');
    expect(readTitles(view.container)).toEqual(['Gate', 'Reverb']);
  });

  it('keeps the search when it goes to another page', async () => {
    PedalboardService.findPlugins.mockImplementation(findPluginsOnTwoPages);
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '2' });
    await flushPromises();

    expect(readSearchCalls()).toEqual([['name=gate', 1, PAGE_SIZE], ['name=gate', 2, PAGE_SIZE]]);
    expect(PedalboardService.getPlugins).not.toHaveBeenCalled();
  });

  it('lists every plugin of another page without a search', async () => {
    PedalboardService.getPlugins.mockResolvedValue({ ...ALL_PLUGINS, count: 12, numberPages: 2 });
    view = renderMyPlugins({ search: '' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '2' });
    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls).toEqual([buildPageCall(1), buildPageCall(2)]);
    expect(PedalboardService.findPlugins).not.toHaveBeenCalled();
  });

  it('lists the first page of a new search of the address', async () => {
    PedalboardService.findPlugins.mockImplementation(findPluginsOnTwoPages);
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '2' });
    await flushPromises();
    PedalboardService.findPlugins.mockResolvedValue({
      data: [{ _id: 'reverb', name: 'Reverb' }], count: 1, currentPage: 1, numberPages: 1
    });
    await view.goToSearch('?name=reverb');
    await flushPromises();

    expect(readSearchCalls()).toEqual([
      ['name=gate', 1, PAGE_SIZE],
      ['name=gate', 2, PAGE_SIZE],
      ['name=reverb', 1, PAGE_SIZE]
    ]);
    expect(readTitles(view.container)).toEqual(['Reverb']);
  });

  it('lists every plugin once the search leaves the address', async () => {
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    await view.goToSearch('');
    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls).toEqual([buildPageCall(1)]);
    expect(readTitles(view.container)).toEqual(['Gate', 'Reverb']);
  });

  it('keeps the plugins of the new search when the previous one answers last', async () => {
    let answerPreviousSearch;
    PedalboardService.findPlugins.mockReturnValueOnce(new Promise((resolve) => {
      answerPreviousSearch = resolve;
    }));
    view = renderMyPlugins({ search: '?name=reverb' });
    await view.goToSearch('?name=gate');
    await flushPromises();
    answerPreviousSearch({ data: [{ _id: 'reverb', name: 'Reverb' }], count: 1, numberPages: 1 });
    await flushPromises();

    expect(readTitles(view.container)).toEqual(['Gate']);
  });

  it('keeps the error of the new search when the previous one fails last', async () => {
    let failPreviousSearch;
    PedalboardService.findPlugins.mockReturnValueOnce(new Promise((resolve, reject) => {
      failPreviousSearch = reject;
    }));
    view = renderMyPlugins({ search: '?name=reverb' });
    await view.goToSearch('?name=gate');
    await flushPromises();
    failPreviousSearch(new Error('The request failed (500)'));
    await flushPromises();

    expect(readErrorText(view.container)).toBeNull();
    expect(readTitles(view.container)).toEqual(['Gate']);
  });

  it('loads nothing again when the search of the address stays the same', async () => {
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    await view.goToSearch('?name=gate');
    await flushPromises();

    expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(1);
  });

  it('goes to the last page when it holds fewer plugins than pages', async () => {
    PedalboardService.getPlugins.mockImplementation(getTwoPluginsOnTwoPages);
    view = renderMyPlugins({ search: '' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '2' });
    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls).toEqual([buildPageCall(1), buildPageCall(2)]);
  });

  it('loads no page after the last one', async () => {
    PedalboardService.getPlugins.mockImplementation(getPluginsOnThreePages);
    view = renderMyPlugins({ search: '' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '3' });
    await flushPromises();
    clickNavigation({ container: view.container, selector: '.next-page' });
    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls).toEqual([buildPageCall(1), buildPageCall(3)]);
  });

  it('loads no page before the first one', async () => {
    PedalboardService.getPlugins.mockImplementation(getPluginsOnThreePages);
    view = renderMyPlugins({ search: '' });
    await flushPromises();
    clickNavigation({ container: view.container, selector: '.previous-page' });
    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls).toEqual([buildPageCall(1)]);
  });

  it('reloads the searched plugins of the page after a delete', async () => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue(ALL_PLUGINS);
    PedalboardService.findPlugins.mockImplementation(findPluginsOnTwoPages);
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    clickPageButton({ container: view.container, label: '2' });
    await flushPromises();
    clickFirstDeleteButton(view.container);
    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledWith({
      id: 'gate', page: 2, pageSize: PAGE_SIZE
    });
    expect(readSearchCalls()).toEqual([
      ['name=gate', 1, PAGE_SIZE],
      ['name=gate', 2, PAGE_SIZE],
      ['name=gate', 2, PAGE_SIZE]
    ]);
    expect(readTitles(view.container)).toEqual(['Gate']);
  });

  it('shows the message of a failed reload after a delete', async () => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue(ALL_PLUGINS);
    view = renderMyPlugins({ search: '?name=gate' });
    await flushPromises();
    PedalboardService.findPlugins.mockRejectedValue(new Error('The request failed (500)'));
    clickFirstDeleteButton(view.container);
    await flushPromises();

    expect(readErrorText(view.container)).toBe('The request failed (500)');
  });

  it('shows no message once the plugins are loaded', async () => {
    view = renderMyPlugins({ search: '' });
    await flushPromises();

    expect(readErrorText(view.container)).toBeNull();
  });

  it('links each plugin to the form that edits it', async () => {
    view = renderMyPlugins();
    await flushPromises();

    const editLink = view.container.querySelector('[aria-label="Edit Gate"]');

    expect(editLink.getAttribute('href')).toBe('/plugins/gate/edit');
  });
});
