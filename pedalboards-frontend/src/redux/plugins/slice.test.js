// Store
import setupStore from '../store';

// Test utils
import { jsonResponse } from '../../test-utils/fetch';

// Slice
import { loadPlugins, selectPluginsPage } from './slice';

const PLUGIN = { _id: 'abgate', label: 'Gate' };
const PAGE_SIZE = 10;
const SERVER_ERROR_STATUS = 500;
const HELD_SEARCH = 'brand=MDA&page=2';
const OTHER_SEARCH = 'brand=MDA&page=3';

const fetchedUrl = (index = 0) => new URL(String(window.fetch.mock.calls[index][0]));

const selectPage = ({ store, search }) => selectPluginsPage({
  rootState: store.getState(), search
});

/**
 * Holds each fetch until the test answers it.
 *
 * @returns {Function[]} The function that answers each fetch with a body, in the order of the
 * fetches.
 */
const holdFetch = () => {
  const answers = [];
  vi.spyOn(window, 'fetch').mockImplementation(() => new Promise((resolve) => {
    answers.push(body => resolve(jsonResponse({ body })));
  }));
  return answers;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadPlugins', () => {
  it('is loading before the first request, as the page shows the loader at once', () => {
    expect(selectPage({ store: setupStore() })).toEqual({
      plugins: [], pageCount: 0, pluginCount: 0, isLoading: true, hasFailed: false, errorStatus: null
    });
  });

  it('loads a page of all the plugins without filters', async () => {
    vi.spyOn(window, 'fetch')
      .mockResolvedValue(jsonResponse({ body: { data: [PLUGIN], count: 15, numberPages: 1 } }));
    const store = setupStore();

    const request = store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));
    expect(selectPage({ store }).isLoading).toBe(true);
    await request;

    expect(selectPage({ store })).toEqual({
      plugins: [PLUGIN], pageCount: 1, pluginCount: 15, isLoading: false, hasFailed: false, errorStatus: null
    });
    expect(fetchedUrl().searchParams.get('page')).toBe('2');
    expect(fetchedUrl().searchParams.get('pagesize')).toBe(String(PAGE_SIZE));
    expect(fetchedUrl().search).not.toContain('filterby');
  });

  it('loads the plugins of the search and the filters of the query', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: [PLUGIN] } }));
    const store = setupStore();

    await store.dispatch(loadPlugins({
      query: { search: { field: 'category', text: 'Delay' }, brands: ['MDA'], page: 1 }, pageSize: PAGE_SIZE
    }));

    expect(fetchedUrl().searchParams.get('filterby[categories]')).toBe('Delay');
    expect(fetchedUrl().searchParams.get('brand')).toBe('MDA');
    expect(selectPage({ store }).plugins).toEqual([PLUGIN]);
  });

  it.each([
    ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS }))]
  ])('stores the failure when %s, without throwing', async (description, answer) => {
    vi.spyOn(window, 'fetch').mockImplementation(answer);
    const store = setupStore();

    const action = await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    expect(action.type).toBe(loadPlugins.rejected.type);
    expect(selectPage({ store })).toMatchObject({ isLoading: false, hasFailed: true });
    expect(store.getState().plugins.error).toContain('/api/plugins');
  });

  it.each([
    ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS })), SERVER_ERROR_STATUS],
    ['the network fails', () => Promise.reject(new TypeError('Failed to fetch')), null],
    ['the answer is not JSON', () => Promise.resolve({ ok: true, status: 200, json: () => Promise.reject(new SyntaxError('<html>')) }), 200]
  ])('keeps the HTTP status of the failure when %s', async (description, answer, expectedStatus) => {
    vi.spyOn(window, 'fetch').mockImplementation(answer);
    const store = setupStore();

    await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    expect(store.getState().plugins.errorStatus).toBe(expectedStatus);
    expect(selectPage({ store }).errorStatus).toBe(expectedStatus);
  });

  it('gives no status while no failure shows', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: [PLUGIN], numberPages: 1 } }));
    const store = setupStore();

    await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    expect(selectPage({ store }).errorStatus).toBeNull();
  });

  it('keeps the plugins of the last page when a request fails', async () => {
    vi.spyOn(window, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ body: { data: [PLUGIN], numberPages: 1 } }))
      .mockRejectedValueOnce(new TypeError('offline'));
    const store = setupStore();

    await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));
    await store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));

    expect(selectPage({ store })).toMatchObject({
      plugins: [PLUGIN], pageCount: 1, hasFailed: true
    });
  });

  it('clears the failure when a new request starts', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: SERVER_ERROR_STATUS }));
    const store = setupStore();
    await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    expect(selectPage({ store })).toMatchObject({ isLoading: true, hasFailed: false, errorStatus: null });
    expect(store.getState().plugins.error).toBeNull();
    expect(store.getState().plugins.errorStatus).toBeNull();
  });

  it('ignores the late answer of an earlier request', async () => {
    const answers = holdFetch();
    const store = setupStore();
    const first = store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));
    const second = store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));

    answers[1]({ data: [PLUGIN], numberPages: 2 });
    await second;
    answers[0]({ data: [], numberPages: 1 });
    await first;

    expect(selectPage({ store })).toMatchObject({ plugins: [PLUGIN], pageCount: 2 });
  });

  it('waits for no answer once its request is aborted, and shows no failure', async () => {
    holdFetch();
    const store = setupStore();

    const request = store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));
    request.abort();
    await request;

    expect(store.getState().plugins).toMatchObject({ status: 'idle', error: null, requestId: null });
  });

  it('ignores the abort of an earlier request', async () => {
    const answers = holdFetch();
    const store = setupStore();
    const first = store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));
    const second = store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));

    first.abort();
    await first;
    expect(selectPage({ store }).isLoading).toBe(true);
    answers[1]({ data: [PLUGIN], numberPages: 2 });
    await second;

    expect(selectPage({ store })).toMatchObject({ plugins: [PLUGIN], isLoading: false });
  });

  it('gives an empty page for an answer without plugins', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: 'none' } }));
    const store = setupStore();

    await store.dispatch(loadPlugins({ query: { page: 1 }, pageSize: PAGE_SIZE }));

    expect(selectPage({ store })).toMatchObject({ plugins: [], pageCount: 0 });
  });

  describe('with the list of a URL held in the store', () => {
    const setupHeldList = async ({ search = HELD_SEARCH } = {}) => {
      vi.spyOn(window, 'fetch').mockImplementation(
        () => Promise.resolve(jsonResponse({ body: { data: [PLUGIN], numberPages: 3 } }))
      );
      const store = setupStore();
      await store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE, search }));
      return store;
    };

    it('keeps showing the list while that URL reloads', async () => {
      const store = await setupHeldList();
      holdFetch();

      store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE, search: HELD_SEARCH }));

      expect(selectPage({ store, search: HELD_SEARCH })).toEqual({
        plugins: [PLUGIN], pageCount: 3, pluginCount: 1, isLoading: false, hasFailed: false, errorStatus: null
      });
    });

    it('holds the list of the URL without a query string too', async () => {
      const store = await setupHeldList({ search: '' });
      holdFetch();

      store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE, search: '' }));

      expect(selectPage({ store, search: '' }).isLoading).toBe(false);
    });

    it('keeps showing the list when its reload fails', async () => {
      const store = await setupHeldList();
      vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: SERVER_ERROR_STATUS }));

      await store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE, search: HELD_SEARCH }));

      expect(selectPage({ store, search: HELD_SEARCH })).toMatchObject({
        plugins: [PLUGIN], isLoading: false, hasFailed: false, errorStatus: null
      });
    });

    it('still holds the list once its reload is aborted', async () => {
      const store = await setupHeldList();
      holdFetch();

      const request = store.dispatch(loadPlugins({
        query: { page: 2 }, pageSize: PAGE_SIZE, search: HELD_SEARCH
      }));
      request.abort();
      await request;

      expect(selectPage({ store, search: HELD_SEARCH })).toMatchObject({
        plugins: [PLUGIN], isLoading: false
      });
    });

    it('shows the loader and the failure of another URL', async () => {
      const store = await setupHeldList();
      holdFetch();

      store.dispatch(loadPlugins({ query: { page: 3 }, pageSize: PAGE_SIZE, search: OTHER_SEARCH }));
      expect(selectPage({ store, search: OTHER_SEARCH }).isLoading).toBe(true);

      vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('offline'));
      await store.dispatch(loadPlugins({ query: { page: 3 }, pageSize: PAGE_SIZE, search: OTHER_SEARCH }));
      expect(selectPage({ store, search: OTHER_SEARCH }).hasFailed).toBe(true);
    });

    it('holds nothing before an answer, or for a request naming no URL', async () => {
      const emptyStore = setupStore();

      expect(selectPage({ store: emptyStore, search: HELD_SEARCH }).isLoading).toBe(true);
      expect(selectPage({ store: emptyStore, search: undefined }).isLoading).toBe(true);
      expect(selectPage({ store: emptyStore, search: null }).isLoading).toBe(true);

      vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: [PLUGIN] } }));
      const store = setupStore();
      await store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));
      holdFetch();
      store.dispatch(loadPlugins({ query: { page: 2 }, pageSize: PAGE_SIZE }));

      expect(selectPage({ store }).isLoading).toBe(true);
    });
  });
});
