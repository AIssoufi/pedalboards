// Dependencies
import { waitFor } from '@testing-library/react';

// Redux
import setupStore from '../store';
import { loadAccount } from '../account/slice';
import { selectFavouriteIds, toggleFavourite } from '../favourites/slice';

// Constants
import { ACCOUNT_STATUS } from '../account/constants';

// Utils
import { jsonResponse } from '../../test-utils/fetch';

const MEMBER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa', image: null, role: 'member'
};
const SIGNED_IN = { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER };
const SIGNED_OUT = { status: ACCOUNT_STATUS.SIGNED_OUT, member: null };

/**
 * Creates a store with an account and favourites.
 *
 * @param {Object} params
 * @param {Object} params.account - State of the account.
 * @param {string[]} [params.ids] - Favourites of the browser.
 * @returns The store.
 */
const storeWith = ({ account, ids = [] }) => setupStore({ preloadedState: { account, favourites: { ids } } });

/**
 * Lists the requests sent so far.
 *
 * @returns {Array<{ url: string, method: string, body: unknown }>} Their URL, method and body.
 */
const sentRequests = () => window.fetch.mock.calls.map(([url, init]) => ({
  url, method: init?.method ?? 'GET', body: init?.body === undefined ? undefined : JSON.parse(init.body)
}));

/**
 * Answers the fetches in their order, then rejects the others.
 *
 * @param {...*} answers - Answers: a body, or an Error to reject with.
 */
const answerFetches = (...answers) => {
  const spy = vi.spyOn(window, 'fetch');
  answers.forEach((answer) => {
    if (answer instanceof Error) spy.mockRejectedValueOnce(answer);
    else spy.mockResolvedValueOnce(answer);
  });
  spy.mockRejectedValue(new TypeError('offline'));
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('when the session of a member is read', () => {
  it('imports the favourites of the browser, then shows those of the account', async () => {
    answerFetches(jsonResponse({ body: { data: { added: 1, ids: ['mda-ambience', 'abgate'] } } }));
    const store = storeWith({ account: SIGNED_OUT, ids: ['abgate'] });

    store.dispatch(loadAccount.fulfilled(MEMBER, 'request'));

    await waitFor(() => expect(selectFavouriteIds(store.getState())).toEqual(['mda-ambience', 'abgate']));
    expect(sentRequests()).toEqual([{ url: '/api/me/favourites/import', method: 'POST', body: { ids: ['abgate'] } }]);
  });

  it('reads the favourites of the account when the browser has none', async () => {
    answerFetches(jsonResponse({ body: { data: ['abgate'] } }));
    const store = storeWith({ account: SIGNED_OUT });

    store.dispatch(loadAccount.fulfilled(MEMBER, 'request'));

    await waitFor(() => expect(selectFavouriteIds(store.getState())).toEqual(['abgate']));
    expect(sentRequests()).toEqual([{ url: '/api/me/favourites', method: 'GET', body: undefined }]);
  });

  it('keeps the favourites of the browser when the API fails', async () => {
    answerFetches(jsonResponse({ body: { msg: 'down' }, status: 503 }));
    const store = storeWith({ account: SIGNED_OUT, ids: ['abgate'] });

    store.dispatch(loadAccount.fulfilled(MEMBER, 'request'));

    await waitFor(() => expect(window.fetch).toHaveBeenCalledTimes(1));
    expect(selectFavouriteIds(store.getState())).toEqual(['abgate']);
  });

  it('asks nothing of a signed-out visitor', () => {
    answerFetches();
    const store = storeWith({ account: SIGNED_OUT, ids: ['abgate'] });

    store.dispatch(loadAccount.fulfilled(null, 'request'));

    expect(window.fetch).not.toHaveBeenCalled();
  });
});

describe('when a signed-in member clicks a heart', () => {
  it('adds the favourite to the account, and shows the favourites that it answers', async () => {
    answerFetches(jsonResponse({ body: { data: ['c-autofilter', 'abgate'] } }));
    const store = storeWith({ account: SIGNED_IN, ids: ['abgate'] });

    store.dispatch(toggleFavourite('c-autofilter'));

    expect(selectFavouriteIds(store.getState())).toEqual(['abgate', 'c-autofilter']);
    await waitFor(() => expect(selectFavouriteIds(store.getState())).toEqual(['c-autofilter', 'abgate']));
    expect(sentRequests()).toEqual([{ url: '/api/me/favourites/c-autofilter', method: 'PUT', body: undefined }]);
  });

  it('removes a favourite from the account', async () => {
    answerFetches(jsonResponse({ body: { data: [] } }));
    const store = storeWith({ account: SIGNED_IN, ids: ['abgate'] });

    store.dispatch(toggleFavourite('abgate'));

    await waitFor(() => expect(sentRequests()).toEqual([{ url: '/api/me/favourites/abgate', method: 'DELETE', body: undefined }]));
    expect(selectFavouriteIds(store.getState())).toEqual([]);
  });

  it('shows the favourites of the account when it refuses the change', async () => {
    answerFetches(jsonResponse({ body: { msg: 'full' }, status: 409 }), jsonResponse({ body: { data: ['abgate'] } }));
    const store = storeWith({ account: SIGNED_IN, ids: ['abgate'] });

    store.dispatch(toggleFavourite('c-autofilter'));

    await waitFor(() => expect(window.fetch).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(selectFavouriteIds(store.getState())).toEqual(['abgate']));
  });

  it('keeps the click in the browser when the API cannot be reached', async () => {
    answerFetches(new TypeError('offline'), new TypeError('offline'));
    const store = storeWith({ account: SIGNED_IN, ids: [] });

    store.dispatch(toggleFavourite('abgate'));

    await waitFor(() => expect(window.fetch).toHaveBeenCalledTimes(2));
    expect(selectFavouriteIds(store.getState())).toEqual(['abgate']);
  });

  it('applies the answer of the last click only', async () => {
    let answerFirst;
    const spy = vi.spyOn(window, 'fetch');
    spy.mockReturnValueOnce(new Promise((resolve) => { answerFirst = resolve; }));
    spy.mockResolvedValueOnce(jsonResponse({ body: { data: ['abgate', 'c-autofilter'] } }));
    const store = storeWith({ account: SIGNED_IN, ids: [] });

    store.dispatch(toggleFavourite('abgate'));
    store.dispatch(toggleFavourite('c-autofilter'));
    await waitFor(() => expect(selectFavouriteIds(store.getState())).toEqual(['abgate', 'c-autofilter']));
    answerFirst(jsonResponse({ body: { data: ['abgate'] } }));

    await new Promise((resolve) => { setTimeout(resolve, 0); });
    expect(selectFavouriteIds(store.getState())).toEqual(['abgate', 'c-autofilter']);
  });

  it('sends nothing for a signed-out visitor', () => {
    answerFetches();
    const store = storeWith({ account: SIGNED_OUT });

    store.dispatch(toggleFavourite('abgate'));

    expect(window.fetch).not.toHaveBeenCalled();
    expect(selectFavouriteIds(store.getState())).toEqual(['abgate']);
  });
});
