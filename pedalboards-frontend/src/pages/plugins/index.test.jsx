// Dependencies
import {
  act, fireEvent, render, screen, waitFor, within
} from '@testing-library/react';
import { Provider } from 'react-redux';

// Stub
import {
  MemoryRouter, Route, Routes, useLocation, useNavigate
} from 'react-router';

// Redux - store
import setupStore from '../../redux/store';

// Constants
import { COMPARE_STORAGE_KEY } from '../../redux/compare/constants';
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';
import { FAVOURITES_STORAGE_KEY } from '../../redux/favourites/constants';
import { PAGE_SIZE } from './constants';

// Services
import { PedalboardService } from '../../services';

// Test utils
import { jsonResponse } from '../../test-utils/fetch';
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';

// Components
import PluginsPage from './index';

const EMPTY_GRID_TEXT = 'No plugin matches your search!';
const EMPTY_CATALOGUE_TEXT = 'No plugins in the catalogue yet.';
// The status region of the page reads the same text as the grid
const GRID_ONLY = { ignore: '[role="status"]' };
// Headings of the panels that replace the grid
const FACETS_ERROR_TEXT = 'Could not load the filters. Check your connection and try again.';
const ERROR_TITLE = 'The plugin library is unplugged';
const FILTERS_TITLE = 'Nothing matches these filters';
const FAVOURITES_TITLE = 'No favourites yet';
const SYSTEM_NOTE = 'Plugins whose systems are unknown are not listed.';
const LOADING_TEXT = 'Loading plugins';
const HEADING_TEXT = 'Find the pedal. Build the board.';
const SERVER_ERROR_STATUS = 500;

const PLUGIN = {
  _id: '5c0d2b8f',
  brand: 'A&B',
  categories: ['Delay'],
  label: 'Echo',
  name: 'Echo delay',
  screenshotUrl: 'http://example.com/screenshot'
};

// Labels that no sort of the page would keep in this order, whatever the case
const LABELS_OF_ANSWER = ['Zeta', 'alpha', 'Beta'];

// Longer than the 900 ms debounce of the search field
const SEARCH_DEBOUNCE_WAIT_MS = 1000;

// Lets the answers of the requests started so far reach the store, and the page render them
const flushAnswers = () => act(async () => {});

// Placeholder cards in the grid, which stand for the plugins of a page while it loads
const countPlaceholderCards = () => document.querySelectorAll('.plugin-card-placeholder').length;

// Parameters of the page in a fetched URL
const PAGE_PARAMS = ['page', 'pagesize'];

// Search, filters and sort of a fetched URL, but its page, the search without its `filterby[...]`
// wrapper: [['name', 'Gx'], ['label', 'Gx'], ['brand', 'MDA'], ['orderby', 'brand']]
const filtersOf = url => [...url.searchParams.entries()]
  .filter(([key]) => !PAGE_PARAMS.includes(key))
  .map(([key, value]) => [key.replace(/^filterby\[(.*)\]$/, '$1'), value]);

// Brands and categories of the API, which the filters list
const FACETS_ANSWER = {
  data: {
    brands: [{ name: 'A&B', count: 1 }, { name: 'MDA', count: 12 }, { name: 'TAP', count: 3 }],
    categories: [{ name: 'Delay', count: 4 }, { name: 'Reverb', count: 7 }]
  }
};

describe('PluginsPage', () => {
  let location;
  let navigate;

  // Keeps the location shown and the navigate function of the router for the assertions
  const RouterSpy = () => {
    location = useLocation();
    navigate = useNavigate();
    return null;
  };

  // Renders the page at a URL, such as '/plugins?brand=MDA', with the API mocked by the caller
  const renderAt = url => render(
    <Provider store={setupStore()}>
      <MemoryRouter initialEntries={[url]}>
        <RouterSpy />
        <Routes>
          <Route path="/plugins" element={<PluginsPage />} />
          <Route path="/plugin/:id" element={null} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );

  /**
   * Renders the page at a URL, with an API that answers each list request with the same page.
   *
   * @param {Object} params
   * @param {string} params.url - URL the router starts at, such as '/plugins?brand=MDA'.
   * @param {number} [params.countPlugins] - Number of pages of the results.
   * @param {Object[]} [params.plugins] - Plugins of the page shown.
   * @param {number} [params.totalCount] - Number of plugins on all the pages of the results.
   * @param {number} [params.status] - HTTP status of the answers, such as 500 for a failure.
   */
  const renderPage = async ({
    url, countPlugins = 1, plugins = [], totalCount = plugins.length, status
  }) => {
    vi.spyOn(window, 'fetch').mockImplementation(() => Promise.resolve(jsonResponse({
      body: { data: plugins, count: totalCount, numberPages: countPlugins },
      status
    })));
    renderAt(url);
    // Lets the answer of the first request reach the store
    await flushAnswers();
  };

  const fetchCount = () => window.fetch.mock.calls.length;

  // Filters, page and page size of the last list request
  const lastFetch = () => {
    const url = new URL(String(window.fetch.mock.calls[fetchCount() - 1][0]));
    return {
      filters: filtersOf(url),
      page: Number(url.searchParams.get('page')),
      pageSize: Number(url.searchParams.get('pagesize'))
    };
  };

  const getPaginationButton = name => within(screen.getByRole('navigation', { name: 'Pagination' }))
    .getByRole('button', { name });
  const getPageButton = pageNumber => getPaginationButton(String(pageNumber));

  // The trigger of the menu of the fields, named after the field searched, such as 'Search in brand'
  const getFieldTrigger = () => screen.getByRole('button', { name: /^Search in/ });

  // The fields are filled without an input event, which would start the debounce of the field. The
  // field to search in is the hidden input of its menu
  const fillSearch = ({ value, filter }) => {
    const input = screen.getByRole('searchbox');
    input.value = value;
    if (filter) input.form.elements.field.value = filter;
    return input.form;
  };

  // The brands and categories answer at once, so that the fetches of the tests are those of the
  // plugins alone
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'getFacets').mockResolvedValue(FACETS_ANSWER);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows placeholder cards, then the plugins of the answer', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({
      body: { data: [PLUGIN], count: 1, numberPages: 1 }
    }));
    render(
      <Provider store={setupStore()}>
        <MemoryRouter initialEntries={['/plugins']}>
          <PluginsPage />
        </MemoryRouter>
      </Provider>
    );

    expect(countPlaceholderCards()).toBe(PAGE_SIZE);
    expect(await screen.findByRole('link', { name: 'Echo' })).toBeDefined();
    expect(countPlaceholderCards()).toBe(0);
  });

  it('keeps the order of the answer, which the API sorts on the printed labels', async () => {
    const plugins = LABELS_OF_ANSWER.map(label => ({ ...PLUGIN, _id: label, name: label, label }));
    await renderPage({ url: '/plugins', plugins });

    const labelsShown = screen.getAllByRole('link')
      .map(link => link.textContent)
      .filter(text => LABELS_OF_ANSWER.includes(text));

    expect(labelsShown).toEqual(LABELS_OF_ANSWER);
  });

  it('titles the page with its one top level heading', async () => {
    await renderPage({ url: '/plugins' });

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent))
      .toEqual([HEADING_TEXT]);
  });

  it('says that the catalogue is empty, not that a search found nothing, for an answer without plugins', async () => {
    await renderPage({ url: '/plugins', countPlugins: 0 });

    expect(screen.getByText(EMPTY_CATALOGUE_TEXT, GRID_ONLY)).toBeDefined();
    expect(screen.queryByText(EMPTY_GRID_TEXT)).toBeNull();
  });

  it.each([
    ['a search', '/plugins?q=Gx'],
    ['a system', '/plugins?system=linux'],
    ['a category', '/plugins?category=Delay'],
    ['a brand', '/plugins?brand=MDA'],
    ['the favourites only', '/plugins?favourites=only']
  ])('never says that the catalogue is empty when %s finds no plugin', async (_case, url) => {
    await renderPage({ url, countPlugins: 0 });
    await waitPastLiveRegionSettling();

    expect(document.body.textContent).not.toContain(EMPTY_CATALOGUE_TEXT);
    expect(screen.getByRole('status').textContent).not.toBe('');
  });

  it('does not say that the catalogue is empty while its plugins load', async () => {
    vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));
    renderAt('/plugins');
    await waitPastLiveRegionSettling();

    expect(document.body.textContent).not.toContain(EMPTY_CATALOGUE_TEXT);
  });

  it('does not say that the catalogue is empty when its plugins fail to load', async () => {
    await renderPage({ url: '/plugins', status: SERVER_ERROR_STATUS });
    await waitPastLiveRegionSettling();

    expect(document.body.textContent).not.toContain(EMPTY_CATALOGUE_TEXT);
  });

  it('fetches the first page of all the plugins without a filter', async () => {
    await renderPage({ url: '/plugins' });

    expect(fetchCount()).toBe(1);
    expect(lastFetch()).toEqual({ filters: [], page: 1, pageSize: 10 });
  });

  it('fetches the filter and the page of the URL', async () => {
    await renderPage({ url: '/plugins?categories=Delay&page=3', countPlugins: 4 });

    expect(lastFetch()).toEqual({ filters: [['categories', 'Delay']], page: 3, pageSize: 10 });
    expect(getPageButton(3).getAttribute('aria-current')).toBe('page');
  });

  it('introduces the library above the search', async () => {
    await renderPage({ url: '/plugins' });

    expect(screen.getByText('LV2 effects library')).toBeDefined();
    expect(screen.getByText('Browse the audio plugins of the library, each shown as its pedal.'))
      .toBeDefined();
    expect(screen.getByRole('search')).toBeDefined();
  });

  it('opens the page of a plugin from the one link of its card', async () => {
    await renderPage({ url: '/plugins', plugins: [PLUGIN] });
    const card = screen.getByRole('article');

    expect(within(card).getAllByRole('link')).toHaveLength(1);
    fireEvent.click(within(card).getByRole('link', { name: 'Echo' }));

    expect(location.pathname).toBe(`/plugin/${PLUGIN._id}`);
  });

  it('shows one pagination, below the list', async () => {
    await renderPage({ url: '/plugins', countPlugins: 3, plugins: [PLUGIN] });

    const paginations = screen.getAllByRole('navigation', { name: 'Pagination' });
    const list = screen.getByRole('region', { name: 'Plugin list' });
    expect(paginations).toHaveLength(1);
    // compareDocumentPosition answers with a bit mask
    expect(list.compareDocumentPosition(paginations[0]) & Node.DOCUMENT_POSITION_FOLLOWING)
      .toBeTruthy();
  });

  it('keeps the filter when it goes to another page', async () => {
    await renderPage({ url: '/plugins?brand=MDA', countPlugins: 3 });

    fireEvent.click(getPageButton(2));
    await flushAnswers();

    expect(location.search).toBe('?brand=MDA&page=2');
    expect(lastFetch()).toEqual({ filters: [['brand', 'MDA']], page: 2, pageSize: 10 });
  });

  it('keeps the filter on the next page', async () => {
    await renderPage({ url: '/plugins?brand=MDA&page=2', countPlugins: 3 });

    fireEvent.click(getPaginationButton('Next page'));
    await flushAnswers();

    expect(location.search).toBe('?brand=MDA&page=3');
    expect(lastFetch().page).toBe(3);
  });

  it.each([
    ['next', 'Next page', '/plugins?brand=MDA&page=3'],
    ['previous', 'Previous page', '/plugins?brand=MDA']
  ])('stays on the page when there is no %s page', async (direction, buttonName, url) => {
    await renderPage({ url, countPlugins: 3 });
    const { search } = location;

    fireEvent.click(getPaginationButton(buttonName));
    await flushAnswers();

    expect(location.search).toBe(search);
    expect(fetchCount()).toBe(1);
  });

  describe('when the visitor comes back from a plugin', () => {
    const openPluginAndComeBack = async () => {
      await act(async () => { navigate(`/plugin/${PLUGIN._id}`); });
      expect(screen.queryByRole('heading', { level: 1 })).toBeNull();

      await act(async () => { navigate(-1); });
    };

    it.each([
      ['the first page', '/plugins'],
      ['another page', '/plugins?page=3'],
      ['a filtered list', '/plugins?brand=MDA'],
      ['a filtered list on another page', '/plugins?brand=MDA&page=2']
    ])('shows the list of %s while it reloads, with no placeholder cards', async (listName, url) => {
      await renderPage({ url, countPlugins: 3, plugins: [PLUGIN] });
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));

      await openPluginAndComeBack();

      expect(window.fetch).toHaveBeenCalled();
      expect(countPlaceholderCards()).toBe(0);
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
    });

    it('reloads the list behind the scenes', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      await openPluginAndComeBack();

      expect(fetchCount()).toBe(2);
    });

    it('keeps the list and shows no error when its reload fails', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });
      vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('offline'));

      await openPluginAndComeBack();
      await flushAnswers();

      expect(screen.queryByText(ERROR_TITLE)).toBeNull();
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
    });

    it('shows placeholder cards for a list that the store no longer holds', async () => {
      await renderPage({ url: '/plugins', countPlugins: 3, plugins: [PLUGIN] });
      fireEvent.click(getPageButton(2));
      await flushAnswers();
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));

      await act(async () => { navigate(-1); });

      expect(countPlaceholderCards()).toBe(PAGE_SIZE);
    });
  });

  describe('moving the focus on a page change', () => {
    const getList = () => screen.getByRole('region', { name: 'Plugin list' });

    it.each([
      ['Next page', '?page=3'],
      ['Previous page', ''],
      ['3', '?page=3']
    ])('moves it to the list after %s', async (name, search) => {
      await renderPage({ url: '/plugins?page=2', countPlugins: 3, plugins: [PLUGIN] });

      fireEvent.click(getPaginationButton(name));
      await flushAnswers();

      expect(location.search).toBe(search);
      expect(document.activeElement).toBe(getList());
    });

    it('keeps the focus on the list while placeholder cards replace the grid', async () => {
      await renderPage({ url: '/plugins', countPlugins: 3, plugins: [PLUGIN] });
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));

      fireEvent.click(getPaginationButton('Next page'));
      await flushAnswers();

      expect(countPlaceholderCards()).toBe(PAGE_SIZE);
      expect(document.activeElement).toBe(getList());
    });

    it.each([
      ['next', 'Next page', '/plugins?page=3'],
      ['previous', 'Previous page', '/plugins']
    ])('leaves it alone when there is no %s page', async (direction, name, url) => {
      await renderPage({ url, countPlugins: 3, plugins: [PLUGIN] });
      const button = getPaginationButton(name);
      button.focus();

      fireEvent.click(button);
      await flushAnswers();

      expect(document.activeElement).toBe(button);
    });
  });

  it('starts a new search on the first page, keeping the filters and the sort', async () => {
    await renderPage({ url: '/plugins?brand=MDA&sort=brand&page=4', countPlugins: 5 });

    fireEvent.submit(fillSearch({ value: ' Gx ', filter: 'category' }));
    await flushAnswers();

    expect(location.search).toBe('?q=Gx&in=category&brand=MDA&sort=brand');
    expect(location.pathname).toBe('/plugins');
    expect(lastFetch()).toEqual({
      filters: [['categories', 'Gx'], ['brand', 'MDA'], ['orderby', 'brand']],
      page: 1,
      pageSize: 10
    });
  });

  it('searches the text at once in the field picked in the menu', async () => {
    await renderPage({ url: '/plugins?page=2', countPlugins: 3 });
    fillSearch({ value: 'Gx' });

    fireEvent.click(getFieldTrigger());
    fireEvent.click(screen.getByRole('option', { name: /^Brand/ }));
    await flushAnswers();

    expect(location.search).toBe('?q=Gx&in=brand');
    expect(lastFetch()).toEqual({ filters: [['brand', 'Gx']], page: 1, pageSize: 10 });
    expect(getFieldTrigger().getAttribute('aria-label')).toBe('Search in brand');
  });

  it.each([
    ['all the plugins', '/plugins?q=Gx&page=2', '', []],
    ['the plugins of the filters', '/plugins?q=Gx&brand=MDA&page=2', '?brand=MDA', [['brand', 'MDA']]]
  ])('lists %s again when the search is emptied', async (_case, url, search, filters) => {
    await renderPage({ url, countPlugins: 3 });

    fireEvent.submit(fillSearch({ value: '' }));
    await flushAnswers();

    expect(location.search).toBe(search);
    expect(lastFetch()).toEqual({ filters, page: 1, pageSize: 10 });
  });

  it.each([
    ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS }))]
  ])('shows an error message in place of the grid when %s', async (description, answer) => {
    await renderPage({ url: '/plugins' });
    window.fetch.mockImplementation(answer);

    fireEvent.submit(fillSearch({ value: 'Gx' }));
    await flushAnswers();

    expect((await screen.findByRole('alert')).textContent).toContain(ERROR_TITLE);
    expect(screen.queryByText(EMPTY_GRID_TEXT)).toBeNull();
    expect(countPlaceholderCards()).toBe(0);
  });

  it('shows the plugins again once a new search answers', async () => {
    await renderPage({ url: '/plugins', plugins: [PLUGIN] });
    window.fetch.mockRejectedValueOnce(new TypeError('offline'));
    fireEvent.submit(fillSearch({ value: 'Gx' }));
    await flushAnswers();
    expect(await screen.findByRole('alert')).toBeDefined();

    fireEvent.submit(fillSearch({ value: 'Echo' }));
    await flushAnswers();

    expect(await screen.findByRole('link', { name: 'Echo' })).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['a field of the menu', '/plugins?q=Gx&in=brand', 'Search in brand'],
    ['the name, the field by default', '/plugins?q=Gx', 'Search in name'],
    ['a field of a former URL', '/plugins?categories=Gx', 'Search in category'],
    // The label is no longer in the menu: the name stands in, since a name search finds labels too
    ['the label of a former URL', '/plugins?label=Gx', 'Search in name']
  ])('shows the search of the URL in the search form for %s', async (_case, url, triggerName) => {
    await renderPage({ url });

    expect(screen.getByRole('searchbox').value).toBe('Gx');
    expect(getFieldTrigger().getAttribute('aria-label')).toBe(triggerName);
  });

  it('shows the search of a new URL in the search form', async () => {
    await renderPage({ url: '/plugins?q=MDA&in=brand', plugins: [PLUGIN] });

    await act(async () => { navigate('/plugins?q=Delay&in=category'); });
    await flushAnswers();

    expect(screen.getByRole('searchbox').value).toBe('Delay');
    expect(getFieldTrigger().getAttribute('aria-label')).toBe('Search in category');
  });

  describe('with the debounce delay of the search field', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('runs one search for several keystrokes', async () => {
      await renderPage({ url: '/plugins' });
      const input = screen.getByRole('searchbox');

      ['M', 'MD', 'MDA'].forEach((value) => {
        fireEvent.change(input, { target: { value } });
      });
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_WAIT_MS);
      });
      await flushAnswers();

      expect(location.search).toBe('?q=MDA');
      expect(fetchCount()).toBe(2);
      expect(lastFetch().filters).toEqual([['name', 'MDA'], ['label', 'MDA']]);
    });

    it('finds a word of the printed label through the name of the URL, Back included', async () => {
      await renderPage({ url: '/plugins' });
      const input = screen.getByRole('searchbox');

      fireEvent.change(input, { target: { value: 'SPhaser' } });
      fireEvent.submit(input.form);
      await flushAnswers();

      expect(location.search).toBe('?q=SPhaser');
      expect(lastFetch().filters).toEqual([['name', 'SPhaser'], ['label', 'SPhaser']]);
      expect(getFieldTrigger().getAttribute('aria-label')).toBe('Search in name');

      act(() => {
        navigate(-1);
      });
      await flushAnswers();

      expect(location.search).toBe('');
      expect(lastFetch().filters).toEqual([]);
      expect(input.value).toBe('');
    });

    it('adds one history entry when the search is typed, then submitted', async () => {
      await renderPage({ url: '/plugins' });
      const input = screen.getByRole('searchbox');

      fireEvent.change(input, { target: { value: 'Gx' } });
      fireEvent.submit(input.form);
      // The submit cancels the pending debounce, so nothing searches again once its delay is over
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_WAIT_MS);
      });

      expect(location.search).toBe('?q=Gx');
      await flushAnswers();
      // A second entry for the same search would keep the search after one step back
      act(() => {
        navigate(-1);
      });
      await flushAnswers();
      expect(location.search).toBe('');
    });
  });

  it('ignores the unknown parameters and an invalid page of the URL', async () => {
    await renderPage({ url: '/plugins?utm_source=x&page=abc' });

    expect(lastFetch()).toEqual({ filters: [], page: 1, pageSize: 10 });
  });

  describe('with a page past the last one', () => {
    // Makes the API answer the next list requests with this number of pages
    const answerPageCount = (pageCount) => {
      window.fetch.mockImplementation(() => Promise.resolve(jsonResponse({
        body: { data: [PLUGIN], count: 1, numberPages: pageCount }
      })));
    };

    it('shows the plugins of the last page', async () => {
      await renderPage({ url: '/plugins?page=999', countPlugins: 5, plugins: [PLUGIN] });
      await flushAnswers();

      expect(location.search).toBe('?page=5');
      expect(lastFetch()).toEqual({ filters: [], page: 5, pageSize: 10 });
      expect(getPageButton(5).getAttribute('aria-current')).toBe('page');
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
      expect(screen.queryByText(EMPTY_GRID_TEXT)).toBeNull();
    });

    it('never says that the catalogue is empty, not even before it goes to the last page', async () => {
      const pageTexts = [];
      const observer = new MutationObserver(() => pageTexts.push(document.body.textContent));
      observer.observe(document.body, { childList: true, characterData: true, subtree: true });
      vi.spyOn(window, 'fetch').mockImplementation((url) => {
        const isLastPage = new URL(String(url)).searchParams.get('page') === '5';
        return Promise.resolve(jsonResponse({
          body: { data: isLastPage ? [PLUGIN] : [], count: 41, numberPages: 5 }
        }));
      });

      renderAt('/plugins?page=999');
      await waitPastLiveRegionSettling();
      observer.disconnect();

      expect(location.search).toBe('?page=5');
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
      expect(pageTexts.length).toBeGreaterThan(0);
      expect(pageTexts.filter(text => text.includes(EMPTY_CATALOGUE_TEXT))).toEqual([]);
    });

    it('does not say that the catalogue is empty when the answer has plugins, but none on its page', async () => {
      await renderPage({ url: '/plugins', countPlugins: 5, totalCount: 41 });
      await waitPastLiveRegionSettling();

      expect(document.body.textContent).not.toContain(EMPTY_CATALOGUE_TEXT);
    });

    it('replaces the page in the history, so going back skips it', async () => {
      await renderPage({ url: '/plugins?brand=MDA&page=999', countPlugins: 3 });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&page=3');
      const fetchCountOnLastPage = fetchCount();

      // The URL past the last page was the only entry: there is nothing left to go back to
      await act(async () => {
        navigate(-1);
      });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&page=3');
      expect(fetchCount()).toBe(fetchCountOnLastPage);
    });

    it('stays on the last page', async () => {
      await renderPage({ url: '/plugins?page=5', countPlugins: 5 });
      await flushAnswers();

      expect(location.search).toBe('?page=5');
      expect(fetchCount()).toBe(1);
    });

    it('goes to the last page when a filter leaves fewer pages', async () => {
      await renderPage({ url: '/plugins?page=4', countPlugins: 5 });
      answerPageCount(2);

      await act(async () => {
        navigate('/plugins?brand=MDA&page=4');
      });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&page=2');
      expect(lastFetch()).toEqual({ filters: [['brand', 'MDA']], page: 2, pageSize: 10 });
    });

    it('reads the count of the new search, not the one of the previous answer', async () => {
      await renderPage({ url: '/plugins?page=2', countPlugins: 5 });
      answerPageCount(9);

      await act(async () => {
        navigate('/plugins?brand=MDA&page=7');
      });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&page=7');
      expect(fetchCount()).toBe(2);
    });

    it.each([
      ['/plugins?page=3', 0],
      ['/plugins?page=3', 1]
    ])('goes from %s to the first page of %j pages', async (url, countPlugins) => {
      await renderPage({ url, countPlugins });
      await flushAnswers();

      expect(location.search).toBe('');
      expect(lastFetch().page).toBe(1);
    });

    it('keeps the empty state on the first page of an empty list', async () => {
      await renderPage({ url: '/plugins?brand=MDA&page=3', countPlugins: 0 });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA');
      expect(screen.getByRole('heading', { level: 2, name: FILTERS_TITLE })).toBeDefined();
    });

    it.each(['0', '-3', 'abc', ''])('stays on the URL of the invalid page %j', async (page) => {
      await renderPage({ url: `/plugins?page=${page}`, countPlugins: 5 });
      await flushAnswers();

      expect(location.search).toBe(`?page=${page}`);
      expect(lastFetch().page).toBe(1);
      expect(fetchCount()).toBe(1);
    });

    it('does not move when the request fails', async () => {
      await renderPage({ url: '/plugins?page=999', status: SERVER_ERROR_STATUS });
      await flushAnswers();

      expect(location.search).toBe('?page=999');
      expect(screen.getByText(ERROR_TITLE)).toBeDefined();
    });

    it('ignores the count of a search left before its answer', async () => {
      let answerFirstSearch;
      vi.spyOn(window, 'fetch')
        .mockImplementationOnce(() => new Promise((resolve) => {
          answerFirstSearch = resolve;
        }))
        .mockImplementation(() => Promise.resolve(jsonResponse({
          body: { data: [PLUGIN], count: 1, numberPages: 1 }
        })));
      renderAt('/plugins?page=999');

      await act(async () => {
        navigate('/plugins?brand=MDA');
      });
      await act(async () => {
        answerFirstSearch(jsonResponse({ body: { data: [], count: 0, numberPages: 5 } }));
      });
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA');
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
    });
  });

  describe('its status region', () => {
    const getRegion = () => screen.getByRole('status');
    const statusText = () => getRegion().textContent;

    // Renders the page, then lets its region settle and read the text of the answer
    const renderSettledPage = async (params) => {
      await renderPage(params);
      await waitPastLiveRegionSettling();
    };

    it('is in the page, empty, when the request of the first list starts', () => {
      const regionTexts = [];
      vi.spyOn(window, 'fetch').mockImplementation(() => {
        regionTexts.push(screen.queryAllByRole('status').map(region => region.textContent));
        return new Promise(() => {});
      });

      renderAt('/plugins');

      expect(regionTexts).toEqual([['']]);
    });

    it('reads the waiting once settled, before the first answer', async () => {
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));
      renderAt('/plugins');
      const region = getRegion();

      await waitFor(() => expect(region.textContent).toBe(LOADING_TEXT));
      expect(getRegion()).toBe(region);
    });

    it('never reads a waiting that ends before it settles, only the answer', async () => {
      const regionTexts = [];
      const observer = new MutationObserver(() => regionTexts.push(statusText()));
      vi.spyOn(window, 'fetch').mockImplementation(() => {
        observer.observe(getRegion(), { childList: true, characterData: true, subtree: true });
        return Promise.resolve(jsonResponse({ body: { data: [PLUGIN], count: 1, numberPages: 1 } }));
      });

      renderAt('/plugins');
      await waitPastLiveRegionSettling();
      observer.disconnect();

      expect(regionTexts).toEqual(['1 plugin found']);
    });

    it('reads the count of a list that the store holds once settled, after coming back to it', async () => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      await act(async () => { navigate(`/plugin/${PLUGIN._id}`); });
      const regionTexts = [];
      // The list reloads behind the scenes, without an answer
      window.fetch.mockImplementation(() => {
        regionTexts.push(statusText());
        return new Promise(() => {});
      });

      await act(async () => { navigate(-1); });

      expect(regionTexts).toEqual(['']);
      await waitFor(() => expect(statusText()).toBe('1 plugin found'));
    });

    it('is hidden from the eye', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      expect(getRegion().className).toBe('visually-hidden');
    });

    it.each([
      ['the singular for one plugin', 1, '1 plugin found'],
      ['the plural for several', 2, '2 plugins found'],
      ['the plugins of all the pages', 25, '25 plugins found']
    ])('reads %s', async (description, totalCount, expected) => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN], totalCount });

      expect(statusText()).toBe(expected);
    });

    it('reads the empty text when no plugin matches', async () => {
      await renderSettledPage({ url: '/plugins?brand=MDA' });

      expect(statusText()).toBe(`${FILTERS_TITLE}. No plugin ticks every box. Remove a filter to widen the search.`);
    });

    it('reads that the catalogue is empty when nothing narrows it', async () => {
      await renderSettledPage({ url: '/plugins', countPlugins: 0 });

      expect(statusText()).toBe(EMPTY_CATALOGUE_TEXT);
    });

    it('reads nothing when the first list fails to load, leaving the failure to the alert', async () => {
      await renderSettledPage({ url: '/plugins', status: SERVER_ERROR_STATUS });

      expect(screen.getByRole('alert').textContent).toContain(ERROR_TITLE);
      expect(statusText()).toBe('');
    });

    it('stays the same element through a search, and reads the waiting until an answer of the same count', async () => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      const region = getRegion();
      let answerSearch;
      window.fetch.mockImplementation(() => new Promise((resolve) => {
        answerSearch = resolve;
      }));

      fireEvent.submit(fillSearch({ value: 'Gx' }));
      await flushAnswers();

      expect(countPlaceholderCards()).toBe(PAGE_SIZE);
      expect(getRegion()).toBe(region);
      expect(region.textContent).toBe(LOADING_TEXT);

      await act(async () => {
        answerSearch(jsonResponse({ body: { data: [PLUGIN], count: 1, numberPages: 1 } }));
      });
      await flushAnswers();

      expect(getRegion()).toBe(region);
      expect(region.textContent).toBe('1 plugin found');
    });

    it('moves from the count to the empty text with the search', async () => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      window.fetch.mockImplementation(() => Promise.resolve(jsonResponse({
        body: { data: [], count: 0, numberPages: 0 }
      })));

      fireEvent.submit(fillSearch({ value: 'Gx' }));
      await flushAnswers();

      expect(statusText()).toBe('No plugin called “Gx”. Check the spelling, or look for it in another field.');
    });

    it.each([
      ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
      ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS }))]
    ])('leaves the failure to the alert when %s', async (description, answer) => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      window.fetch.mockImplementation(answer);

      fireEvent.submit(fillSearch({ value: 'Gx' }));
      await flushAnswers();

      expect((await screen.findByRole('alert')).textContent).toContain(ERROR_TITLE);
      expect(statusText()).toBe('');
    });

    it('reads the count again once a search answers after a failure', async () => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      window.fetch.mockRejectedValueOnce(new TypeError('offline'));
      fireEvent.submit(fillSearch({ value: 'Gx' }));
      await flushAnswers();

      fireEvent.submit(fillSearch({ value: 'Echo' }));
      await flushAnswers();

      expect(statusText()).toBe('1 plugin found');
    });

    it('leaves the focus on the search input', async () => {
      await renderSettledPage({ url: '/plugins', plugins: [PLUGIN] });
      const input = screen.getByRole('searchbox');
      input.focus();

      fireEvent.submit(fillSearch({ value: 'Gx' }));
      await flushAnswers();

      expect(statusText()).toBe('1 plugin found');
      expect(document.activeElement).toBe(input);
    });
  });

  describe('its titles', () => {
    it.each([
      ['with results', { url: '/plugins', plugins: [PLUGIN] }],
      ['on a filter and a page', { url: '/plugins?brand=MDA&page=1', plugins: [PLUGIN] }],
      ['without results', { url: '/plugins' }],
      ['when the plugins fail to load', { url: '/plugins', status: SERVER_ERROR_STATUS }]
    ])('names the tab %s', async (description, page) => {
      await renderPage(page);

      expect(document.title).toBe('Plugins - Pedalboards');
    });

    it.each([
      ['with no query string', '/plugins'],
      ['on a filter and a page', '/plugins?brand=MDA&page=2'],
      ['on a hash', '/plugins#top']
    ])('gives one canonical link without a query string %s', async (description, url) => {
      await renderPage({ url, plugins: [PLUGIN] });

      const links = document.head.querySelectorAll('link[rel="canonical"]');
      expect([...links].map(link => link.href)).toEqual(['https://pedalboards.issoufi.fr/plugins']);
    });

    it('keeps one canonical link while the search changes', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      await act(async () => navigate('/plugins?brand=MDA'));

      const links = document.head.querySelectorAll('link[rel="canonical"]');
      expect([...links].map(link => link.href)).toEqual(['https://pedalboards.issoufi.fr/plugins']);
    });

    it('makes the heading focusable by a script only', async () => {
      await renderPage({ url: '/plugins' });

      const heading = screen.getByRole('heading', { level: 1, name: HEADING_TEXT });
      expect(heading.getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('its filters', () => {
    const getFiltersColumn = () => screen.getByRole('complementary', { name: 'Filters' });
    const getChip = name => within(getFiltersColumn()).getByRole('button', { name });
    const getBrandCheckbox = name => within(getFiltersColumn()).getByRole('checkbox', { name });
    const getChipsOf = group => within(within(getFiltersColumn()).getByRole('group', { name: group }))
      .getAllByRole('button');
    // The chip pressed in a group of chips, one at a time
    const getPickedOf = group => getChipsOf(group)
      .filter(chip => chip.getAttribute('aria-pressed') === 'true')
      .map(chip => chip.textContent);

    it('lists the systems, then the categories and the brands of the API in a column beside the plugins', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      const chips = within(getFiltersColumn()).getAllByRole('button').map(chip => chip.textContent);
      const brands = within(getFiltersColumn()).getAllByRole('checkbox')
        .map(checkbox => checkbox.closest('label').textContent);
      expect(chips).toEqual(['All', 'Linux', 'Windows', 'macOS', 'All', 'Delay', 'Reverb']);
      expect(brands).toEqual(['A&B', 'MDA', 'TAP']);
      expect(PedalboardService.getFacets).toHaveBeenCalledTimes(1);
    });

    it('shows the filters of the URL as picked', async () => {
      await renderPage({ url: '/plugins?system=macos&category=Delay&brand=MDA&brand=TAP' });

      expect(getPickedOf('System')).toEqual(['macOS']);
      expect(getPickedOf('Category')).toEqual(['Delay']);
      expect(getBrandCheckbox('MDA').checked).toBe(true);
      expect(getBrandCheckbox('TAP').checked).toBe(true);
      expect(getBrandCheckbox('A&B').checked).toBe(false);
    });

    it('shows the first page of a category, keeping the search, the brands and the sort', async () => {
      await renderPage({ url: '/plugins?q=Gx&brand=MDA&sort=brand&page=3', countPlugins: 5 });

      fireEvent.click(getChip('Delay'));
      await flushAnswers();

      expect(location.search).toBe('?q=Gx&category=Delay&brand=MDA&sort=brand');
      expect(lastFetch()).toEqual({
        filters: [['name', 'Gx'], ['label', 'Gx'], ['category', 'Delay'], ['brand', 'MDA'], ['orderby', 'brand']],
        page: 1,
        pageSize: 10
      });
    });

    it('lists every category again from "All", keeping the system', async () => {
      await renderPage({ url: '/plugins?system=linux&category=Delay&page=2', countPlugins: 3 });

      fireEvent.click(getChipsOf('Category')[0]);
      await flushAnswers();

      expect(location.search).toBe('?system=linux');
      expect(lastFetch()).toEqual({ filters: [['system', 'linux']], page: 1, pageSize: 10 });
    });

    it('shows the first page of a system, keeping the search, the other filters and the sort', async () => {
      await renderPage({ url: '/plugins?q=Gx&category=Delay&brand=MDA&sort=brand&page=3', countPlugins: 5 });

      fireEvent.click(getChip('Windows'));
      await flushAnswers();

      expect(location.search).toBe('?q=Gx&system=windows&category=Delay&brand=MDA&sort=brand');
      expect(lastFetch()).toEqual({
        filters: [
          ['name', 'Gx'], ['label', 'Gx'], ['system', 'windows'], ['category', 'Delay'], ['brand', 'MDA'],
          ['orderby', 'brand']
        ],
        page: 1,
        pageSize: 10
      });
    });

    it('picks one system at a time, then every plugin again from "All"', async () => {
      await renderPage({ url: '/plugins?system=windows' });

      fireEvent.click(getChip('macOS'));
      await flushAnswers();
      expect(location.search).toBe('?system=macos');
      expect(getPickedOf('System')).toEqual(['macOS']);

      fireEvent.click(getChipsOf('System')[0]);
      await flushAnswers();
      expect(location.search).toBe('');
      expect(getPickedOf('System')).toEqual(['All']);
      expect(lastFetch()).toEqual({ filters: [], page: 1, pageSize: 10 });
    });

    it('comes back to the system left with the back button', async () => {
      await renderPage({ url: '/plugins?system=windows' });
      fireEvent.click(getChip('Linux'));
      await flushAnswers();

      act(() => navigate(-1));
      await flushAnswers();

      expect(location.search).toBe('?system=windows');
      expect(getPickedOf('System')).toEqual(['Windows']);
    });

    it.each(['beos', 'Windows', '', '%20'])('opens the whole catalogue for the unknown system %j', async (system) => {
      await renderPage({ url: `/plugins?system=${system}`, plugins: [PLUGIN] });

      expect(getPickedOf('System')).toEqual(['All']);
      expect(lastFetch().filters).toEqual([]);
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByText(SYSTEM_NOTE)).toBeNull();
    });

    it('keeps the systems while the filters load and once they fail to', async () => {
      let failFacets;
      PedalboardService.getFacets.mockReturnValue(new Promise((_resolve, reject) => { failFacets = reject; }));
      await renderPage({ url: '/plugins?system=linux', plugins: [PLUGIN] });
      const getSystemNames = () => getChipsOf('System').map(chip => chip.textContent);
      expect(getSystemNames()).toEqual(['All', 'Linux', 'Windows', 'macOS']);

      await act(async () => failFacets(new TypeError('offline')));

      expect(within(getFiltersColumn()).getByRole('alert').textContent).toBe(FACETS_ERROR_TEXT);
      expect(getSystemNames()).toEqual(['All', 'Linux', 'Windows', 'macOS']);
      expect(getPickedOf('System')).toEqual(['Linux']);
    });

    it('adds a brand ticked to the brands of the URL, on the first page', async () => {
      await renderPage({ url: '/plugins?brand=MDA&page=2', countPlugins: 3 });

      fireEvent.click(getBrandCheckbox('TAP'));
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&brand=TAP');
      expect(lastFetch()).toEqual({ filters: [['brand', 'MDA'], ['brand', 'TAP']], page: 1, pageSize: 10 });
    });

    it('drops a brand unticked', async () => {
      await renderPage({ url: '/plugins?brand=MDA&brand=TAP' });

      fireEvent.click(getBrandCheckbox('MDA'));
      await flushAnswers();

      expect(location.search).toBe('?brand=TAP');
    });

    it('keeps the brand of a URL that the API no longer lists, so that it can be unticked', async () => {
      await renderPage({ url: '/plugins?brand=Gone' });

      fireEvent.click(getBrandCheckbox('Gone'));
      await flushAnswers();

      expect(location.search).toBe('');
    });

    it('says so when the filters fail to load, the plugins still showing', async () => {
      PedalboardService.getFacets.mockRejectedValue(new TypeError('offline'));
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });
      await flushAnswers();

      expect(within(getFiltersColumn()).getByRole('alert').textContent).toBe(FACETS_ERROR_TEXT);
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
    });

    it('loads the filters again with "Try again", keeping the URL and the plugins', async () => {
      const url = '/plugins?q=Gx&system=linux&brand=MDA&page=2';
      PedalboardService.getFacets.mockRejectedValue(new TypeError('offline'));
      await renderPage({ url, countPlugins: 3, plugins: [PLUGIN] });
      const listFetchCount = fetchCount();
      const getAlert = () => within(getFiltersColumn()).queryByRole('alert');
      const retry = async () => {
        fireEvent.click(within(getFiltersColumn()).getByRole('button', { name: 'Try again' }));
        expect(getAlert()).toBeNull();
        expect(document.activeElement).toBe(within(getFiltersColumn()).getByRole('group', { name: 'Category' }));
        await flushAnswers();
      };

      await retry();
      expect(getAlert().textContent).toBe(FACETS_ERROR_TEXT);

      PedalboardService.getFacets.mockResolvedValue(FACETS_ANSWER);
      await retry();

      expect(getAlert()).toBeNull();
      expect(getChipsOf('Category').map(chip => chip.textContent)).toEqual(['All', 'Delay', 'Reverb']);
      expect(getBrandCheckbox('MDA').checked).toBe(true);
      expect(getPickedOf('System')).toEqual(['Linux']);
      expect(`${location.pathname}${location.search}`).toBe(url);
      expect(PedalboardService.getFacets).toHaveBeenCalledTimes(3);
      expect(fetchCount()).toBe(listFetchCount);
    });
  });

  describe('its sort', () => {
    const getSortTrigger = () => screen.getByRole('button', { name: /^Sort by/ });

    // Picks a sort in its menu, such as 'Brand'
    const pickSort = (name) => {
      fireEvent.click(getSortTrigger());
      fireEvent.click(screen.getByRole('option', { name: new RegExp(`^${name}`) }));
    };

    it('fetches the plugins in the sort of the URL, shown in its menu', async () => {
      await renderPage({ url: '/plugins?sort=label-desc' });

      expect(getSortTrigger().textContent).toBe('Name, Z to A');
      expect(lastFetch()).toEqual({ filters: [['orderby', 'label-desc']], page: 1, pageSize: 10 });
    });

    it('shows the first page of the sort picked, keeping the search and the filters', async () => {
      await renderPage({ url: '/plugins?q=Gx&brand=MDA&page=2', countPlugins: 3 });

      pickSort('Category');
      await flushAnswers();

      expect(location.search).toBe('?q=Gx&brand=MDA&sort=category');
      expect(lastFetch().filters).toEqual([['name', 'Gx'], ['label', 'Gx'], ['brand', 'MDA'], ['orderby', 'category']]);
      expect(lastFetch().page).toBe(1);
    });

    it('leaves the sort by name, the sort by default, out of the URL', async () => {
      await renderPage({ url: '/plugins?sort=brand' });

      pickSort('Name, A to Z');
      await flushAnswers();

      expect(location.search).toBe('');
      expect(lastFetch().filters).toEqual([]);
    });

    it('fetches nothing when the sort shown is picked again', async () => {
      await renderPage({ url: '/plugins?sort=brand' });

      pickSort('Brand');
      await flushAnswers();

      expect(location.search).toBe('?sort=brand');
      expect(fetchCount()).toBe(1);
    });
  });

  describe('its count line', () => {
    const countText = () => document.querySelector('.catalogue-count').textContent;

    it.each([
      ['the plugins of the library with the page', '/plugins', 3, '25 plugins in the library, page 1 of 3'],
      ['the results of a search', '/plugins?q=Gx', 1, '25 results'],
      ['the results of a filter on its page', '/plugins?brand=MDA&page=2', 3, '25 results, page 2 of 3'],
      ['the results of a system', '/plugins?system=windows', 3, '25 results, page 1 of 3']
    ])('reads %s', async (_case, url, countPlugins, expected) => {
      await renderPage({
        url, countPlugins, plugins: [PLUGIN], totalCount: 25
      });

      expect(countText()).toBe(expected);
    });

    it('is empty while the plugins load', async () => {
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));
      renderAt('/plugins');
      // Lets the brands and the categories of the filters answer
      await flushAnswers();

      expect(countText()).toBe('');
    });

    it('is empty when the plugins fail to load', async () => {
      await renderPage({ url: '/plugins', status: SERVER_ERROR_STATUS });

      expect(countText()).toBe('');
    });

    it.each([
      ['with results', { plugins: [PLUGIN] }],
      ['without a result', { countPlugins: 0 }]
    ])('says that the unknown systems are left out while a system is picked, %s', async (_case, answer) => {
      await renderPage({ url: '/plugins?system=windows', ...answer });

      expect(document.querySelector('.catalogue-count').nextElementSibling).toBe(screen.getByText(SYSTEM_NOTE));

      fireEvent.click(within(screen.getByRole('group', { name: 'System' })).getByRole('button', { name: 'All' }));
      await flushAnswers();

      expect(screen.queryByText(SYSTEM_NOTE)).toBeNull();
    });

    it('says it from the moment the plugins load, outside of the status region', async () => {
      vi.spyOn(window, 'fetch').mockImplementation(() => new Promise(() => {}));
      renderAt('/plugins?system=windows');
      await flushAnswers();

      expect(countText()).toBe('');
      expect(screen.getByText(SYSTEM_NOTE).closest('[role="status"]')).toBeNull();
    });

    it('does not say it when the plugins fail to load', async () => {
      await renderPage({ url: '/plugins?system=windows', status: SERVER_ERROR_STATUS });

      expect(screen.getByRole('alert')).toBeDefined();
      expect(screen.queryByText(SYSTEM_NOTE)).toBeNull();
    });
  });

  describe('its favourites', () => {
    const OTHER_PLUGIN = { ...PLUGIN, _id: '7a1e9c3d', label: 'Shimmer' };
    const getSwitch = () => screen.getByRole('switch', { name: 'Favourites only' });
    const storeFavourites = ids => window.localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(ids));
    const readStoredFavourites = () => JSON.parse(window.localStorage.getItem(FAVOURITES_STORAGE_KEY));

    it('fills the heart of a favourite kept by the browser', async () => {
      storeFavourites([OTHER_PLUGIN._id]);
      await renderPage({ url: '/plugins', plugins: [PLUGIN, OTHER_PLUGIN] });

      expect(screen.getByRole('button', { name: 'Favourite Echo' }).getAttribute('aria-pressed')).toBe('false');
      expect(screen.getByRole('button', { name: 'Favourite Shimmer' }).getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps a plugin among the favourites from its heart, then lets it go', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });
      const heart = screen.getByRole('button', { name: 'Favourite Echo' });

      fireEvent.click(heart);

      expect(heart.getAttribute('aria-pressed')).toBe('true');
      expect(readStoredFavourites()).toEqual([PLUGIN._id]);

      fireEvent.click(heart);

      expect(heart.getAttribute('aria-pressed')).toBe('false');
      expect(readStoredFavourites()).toEqual([]);
    });

    it('puts a plugin on the pedalboard from its card, then takes it out', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      fireEvent.click(screen.getByRole('button', { name: 'Add to board, Echo', pressed: false }));

      expect(screen.getByRole('button', { name: 'On your board, Echo', pressed: true })).toBeDefined();
      expect(JSON.parse(window.localStorage.getItem(BOARD_STORAGE_KEY)).pedals).toEqual([{ id: PLUGIN._id, isOn: true }]);

      fireEvent.click(screen.getByRole('button', { name: 'On your board, Echo' }));

      expect(JSON.parse(window.localStorage.getItem(BOARD_STORAGE_KEY)).pedals).toEqual([]);
    });

    it('does not fetch the list again when a favourite changes while every plugin shows', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      fireEvent.click(screen.getByRole('button', { name: 'Favourite Echo' }));
      await flushAnswers();

      expect(fetchCount()).toBe(1);
    });

    it('lists the favourites only from its switch, on the first page, keeping the other filters', async () => {
      storeFavourites([PLUGIN._id, OTHER_PLUGIN._id]);
      await renderPage({ url: '/plugins?brand=MDA&sort=brand&page=2', countPlugins: 3 });

      fireEvent.click(getSwitch());
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA&favourites=only&sort=brand');
      expect(getSwitch().checked).toBe(true);
      expect(lastFetch()).toEqual({
        filters: [['brand', 'MDA'], ['id', PLUGIN._id], ['id', OTHER_PLUGIN._id], ['orderby', 'brand']],
        page: 1,
        pageSize: 10
      });
    });

    it('lists every plugin again once the switch is off', async () => {
      storeFavourites([PLUGIN._id]);
      await renderPage({ url: '/plugins?favourites=only' });

      fireEvent.click(getSwitch());
      await flushAnswers();

      expect(location.search).toBe('');
      expect(lastFetch()).toEqual({ filters: [], page: 1, pageSize: 10 });
    });

    it('fetches the favourites again once one is let go, under the same URL', async () => {
      storeFavourites([PLUGIN._id, OTHER_PLUGIN._id]);
      await renderPage({ url: '/plugins?favourites=only', plugins: [PLUGIN, OTHER_PLUGIN] });

      fireEvent.click(screen.getByRole('button', { name: 'Favourite Echo' }));
      await flushAnswers();

      expect(location.search).toBe('?favourites=only');
      expect(fetchCount()).toBe(2);
      expect(lastFetch().filters).toEqual([['id', OTHER_PLUGIN._id]]);
    });

    it('shows the empty state without a request when there is no favourite', async () => {
      await renderPage({ url: '/plugins?favourites=only', plugins: [PLUGIN] });

      expect(fetchCount()).toBe(0);
      expect(screen.getByRole('heading', { level: 2, name: FAVOURITES_TITLE })).toBeDefined();
    });
  });

  describe('its empty and error states', () => {
    const getList = () => screen.getByRole('region', { name: 'Plugin list' });
    // The panel of a state, around its heading
    const getPanel = name => screen.getByRole('heading', { level: 2, name }).parentElement;
    const searchParams = () => new URLSearchParams(location.search);

    it('searches the text of a search without a result in another field', async () => {
      await renderPage({ url: '/plugins?q=Gx', countPlugins: 0 });
      const panel = getPanel('No plugin called “Gx”');

      expect(within(panel).getByText('0 results')).toBeDefined();
      fireEvent.click(within(panel).getByRole('button', { name: 'Search “Gx” in brand' }));
      await flushAnswers();

      expect(searchParams().get('q')).toBe('Gx');
      expect(searchParams().get('in')).toBe('brand');
      expect(lastFetch().filters).toEqual([['brand', 'Gx']]);
      expect(document.activeElement).toBe(getList());
    });

    it('clears the search, keeping the filters', async () => {
      await renderPage({ url: '/plugins?q=Gx&brand=MDA', countPlugins: 0 });
      const panel = getPanel('No plugin called “Gx”');

      expect(within(panel).getByText(/Your filters are also narrowing the list\./)).toBeDefined();
      fireEvent.click(within(panel).getByRole('button', { name: 'Clear search' }));
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA');
    });

    it('browses a category of the library instead of the search, keeping the system', async () => {
      await renderPage({ url: '/plugins?q=Gx&system=macos', countPlugins: 0 });
      const panel = getPanel('No plugin called “Gx”');

      expect(within(panel).getAllByRole('button', { name: /^(Distortion|Delay|Reverb|Modulator)$/ })
        .map(button => button.textContent)).toEqual(['Delay', 'Reverb']);
      fireEvent.click(within(panel).getByRole('button', { name: 'Reverb' }));
      await flushAnswers();

      expect(location.search).toBe('?system=macos&category=Reverb');
    });

    it('removes the system with its chip, the first one', async () => {
      await renderPage({ url: '/plugins?system=windows&category=Reverb&brand=MDA', countPlugins: 0 });
      const panel = getPanel(FILTERS_TITLE);

      expect(within(panel).getAllByRole('button', { name: /^Remove filter/ }).map(chip => chip.getAttribute('aria-label')))
        .toEqual(['Remove filter Windows', 'Remove filter Reverb', 'Remove filter MDA']);
      fireEvent.click(within(panel).getByRole('button', { name: 'Remove filter Windows' }));
      await flushAnswers();

      expect(location.search).toBe('?category=Reverb&brand=MDA');
      expect(document.activeElement).toBe(getList());
    });

    it('removes one filter with its chip, then all of them', async () => {
      await renderPage({ url: '/plugins?system=linux&category=Reverb&brand=MDA&brand=TAP', countPlugins: 0 });

      fireEvent.click(within(getPanel(FILTERS_TITLE)).getByRole('button', { name: 'Remove filter MDA' }));
      await flushAnswers();

      expect(searchParams().get('system')).toBe('linux');
      expect(searchParams().get('category')).toBe('Reverb');
      expect(searchParams().getAll('brand')).toEqual(['TAP']);
      expect(document.activeElement).toBe(getList());

      fireEvent.click(within(getPanel(FILTERS_TITLE)).getByRole('button', { name: 'Clear all filters' }));
      await flushAnswers();

      expect(location.search).toBe('');
    });

    it('shows all the plugins from the state of the favourites', async () => {
      await renderPage({ url: '/plugins?favourites=only', plugins: [PLUGIN] });

      expect(within(getPanel(FAVOURITES_TITLE)).getByText('0 favourites')).toBeDefined();
      fireEvent.click(within(getPanel(FAVOURITES_TITLE)).getByRole('button', { name: 'Show all plugins' }));
      await flushAnswers();

      expect(location.search).toBe('');
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
    });

    it('repeats the failed request with "Try again", and hides the pagination meanwhile', async () => {
      await renderPage({ url: '/plugins', countPlugins: 3, plugins: [PLUGIN] });
      window.fetch.mockResolvedValue(jsonResponse({ status: SERVER_ERROR_STATUS }));
      fireEvent.click(getPageButton(2));
      await flushAnswers();

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText('GET /api/plugins?page=2 failed, status 500')).toBeDefined();
      expect(within(alert).getByRole('link', { name: 'Report the problem' }).getAttribute('href'))
        .toBe('https://github.com/AIssoufi/pedalboards/issues');
      expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
      const failedFetchCount = fetchCount();

      window.fetch.mockResolvedValue(jsonResponse({ body: { data: [PLUGIN], count: 21, numberPages: 3 } }));
      fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
      expect(document.activeElement).toBe(getList());
      await flushAnswers();

      expect(fetchCount()).toBe(failedFetchCount + 1);
      expect(lastFetch().page).toBe(2);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByRole('link', { name: 'Echo' })).toBeDefined();
      expect(getPageButton(2).getAttribute('aria-current')).toBe('page');
    });
  });

  describe('its compare selection', () => {
    const getTray = () => screen.queryByRole('region', { name: 'Compare selection' });
    const getCompareCheckbox = name => screen.getByRole('checkbox', { name: `Compare ${name}` });

    it('shows no tray while no plugin is ticked', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      expect(getCompareCheckbox('Echo').checked).toBe(false);
      expect(getTray()).toBeNull();
    });

    it('names the plugins ticked in a tray that links to the compare page', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      fireEvent.click(getCompareCheckbox('Echo'));

      expect(getCompareCheckbox('Echo').checked).toBe(true);
      expect(getTray().querySelector('p').textContent).toBe('1 selected Echo');
      expect(within(getTray()).getByRole('link', { name: 'Compare side by side' }).getAttribute('href')).toBe(`/compare?ids=${PLUGIN._id}`);
      expect(JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY))).toEqual([{ id: PLUGIN._id, label: 'Echo' }]);
    });

    it('empties the selection from the tray', async () => {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([{ id: PLUGIN._id, label: 'Echo' }]));
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      fireEvent.click(within(getTray()).getByRole('button', { name: 'Clear' }));

      expect(getTray()).toBeNull();
      expect(getCompareCheckbox('Echo').checked).toBe(false);
    });

    it('keeps the tray of plugins ticked on another page, without fetching them', async () => {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([{ id: 'elsewhere', label: 'Shimmer' }]));
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      expect(getTray().querySelector('p').textContent).toBe('1 selected Shimmer');
      expect(fetchCount()).toBe(1);
    });
  });

  describe('on a phone', () => {
    const getSheetButton = () => screen.getByRole('button', { name: /^Filters/ });
    const getSheet = () => document.querySelector('dialog.filters-sheet');

    // The narrow layout matches, as on a phone
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({
        matches: true,
        addEventListener: () => {},
        removeEventListener: () => {}
      })));
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('moves the filters from their column to a sheet, behind a button', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      expect(screen.queryByRole('complementary', { name: 'Filters' })).toBeNull();
      expect(getSheetButton().getAttribute('aria-haspopup')).toBe('dialog');
      expect(getSheet().hasAttribute('open')).toBe(false);
    });

    it('tells how many filters are on, in the name of the button', async () => {
      await renderPage({ url: '/plugins?q=Gx&category=Delay&brand=MDA&brand=TAP' });

      expect(getSheetButton().getAttribute('aria-label')).toBe('Filters (3 on)');
    });

    it('counts the system for one among the filters on', async () => {
      await renderPage({ url: '/plugins?system=windows' });

      expect(getSheetButton().getAttribute('aria-label')).toBe('Filters (1 on)');
    });

    it('counts "Favourites only" among the filters on', async () => {
      await renderPage({ url: '/plugins?brand=MDA&favourites=only' });

      expect(getSheetButton().getAttribute('aria-label')).toBe('Filters (2 on)');
    });

    it('shows the filters in the sheet, under its title', async () => {
      await renderPage({ url: '/plugins', plugins: [PLUGIN] });

      fireEvent.click(getSheetButton());

      const sheet = screen.getByRole('dialog', { name: 'Filters' });
      const headings = within(sheet).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);
      expect(headings).toEqual(['System', 'Category', 'Brand']);
      expect(within(sheet).getByRole('checkbox', { name: 'MDA' })).toBeDefined();
    });

    it('applies a filter at once, then shows its results from the foot of the sheet', async () => {
      await renderPage({
        url: '/plugins', countPlugins: 1, plugins: [PLUGIN], totalCount: 12
      });
      fireEvent.click(getSheetButton());
      const sheet = screen.getByRole('dialog', { name: 'Filters' });

      fireEvent.click(within(sheet).getByRole('checkbox', { name: 'MDA' }));
      await flushAnswers();

      expect(location.search).toBe('?brand=MDA');
      expect(getSheet().hasAttribute('open')).toBe(true);

      fireEvent.click(within(sheet).getByRole('button', { name: 'Show 12 results' }));

      expect(getSheet().hasAttribute('open')).toBe(false);
      expect(document.activeElement).toBe(getSheetButton());
    });
  });
});
