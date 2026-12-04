// Store
import setupStore from '../store';

// Test utils
import { jsonResponse } from '../../test-utils/fetch';

// Slice
import { loadFacets, selectFacets } from './slice';

const FACETS_ANSWER = {
  msg: 'plugin facets',
  data: { brands: [{ name: 'MDA', count: 12 }], categories: [{ name: 'Delay', count: 4 }] }
};
const SERVER_ERROR_STATUS = 500;

afterEach(() => {
  vi.restoreAllMocks();
});

it('is loading before the first request, with no facet', () => {
  expect(selectFacets(setupStore().getState())).toEqual({
    brands: [], categories: [], isLoading: true, hasFailed: false
  });
});

it('loads the brands and the categories', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: FACETS_ANSWER }));
  const store = setupStore();

  const request = store.dispatch(loadFacets());
  expect(selectFacets(store.getState()).isLoading).toBe(true);
  await request;

  expect(selectFacets(store.getState())).toEqual({
    brands: [{ name: 'MDA', count: 12 }],
    categories: [{ name: 'Delay', count: 4 }],
    isLoading: false,
    hasFailed: false
  });
  expect(String(window.fetch.mock.calls[0][0])).toMatch(/\/api\/facets$/);
});

it('loads them once, however many times it is asked to', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: FACETS_ANSWER }));
  const store = setupStore();

  await Promise.all([store.dispatch(loadFacets()), store.dispatch(loadFacets())]);
  await store.dispatch(loadFacets());

  expect(window.fetch).toHaveBeenCalledTimes(1);
});

it.each([
  ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['the API answers an error', () => Promise.resolve(jsonResponse({ status: SERVER_ERROR_STATUS }))]
])('stores the failure when %s, and loads again when asked', async (_case, answer) => {
  vi.spyOn(window, 'fetch').mockImplementationOnce(answer).mockResolvedValue(jsonResponse({ body: FACETS_ANSWER }));
  const store = setupStore();

  await store.dispatch(loadFacets());
  expect(selectFacets(store.getState())).toMatchObject({ isLoading: false, hasFailed: true });

  await store.dispatch(loadFacets());
  expect(selectFacets(store.getState())).toMatchObject({ hasFailed: false, brands: [{ name: 'MDA', count: 12 }] });
});

it('gives the same object while the facets do not change', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: FACETS_ANSWER }));
  const store = setupStore();
  await store.dispatch(loadFacets());

  expect(selectFacets(store.getState())).toBe(selectFacets(store.getState()));
});
