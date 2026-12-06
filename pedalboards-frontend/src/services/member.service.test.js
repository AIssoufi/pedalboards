import { jsonResponse } from '../test-utils/fetch';
import { RequestError } from '../helpers/request.helper';
import {
  addFavourite,
  createBoard,
  deleteAccount,
  deleteBoard,
  getProfile,
  importBoards,
  importFavourites,
  listBoards,
  listFavourites,
  removeFavourite,
  updateBoard,
  updateDisplayName
} from './member.service';

const CHAIN = [{ id: 'abgate', isOn: true }];
const BOARD = {
  id: 'board-1', name: 'Rig', pedals: CHAIN, description: '', isPublic: false, slug: 'k7mq2x9pa4re'
};

/**
 * Answers the next fetch with a JSON body.
 *
 * @param {Object} params
 * @param {*} [params.body] - Body of the answer.
 * @param {number} [params.status] - Its status, 200 by default.
 */
const answerFetch = ({ body, status } = {}) => vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body, status }));

/**
 * Reads what the last request sent.
 *
 * @returns {{ url: string, method: string, body: unknown }} Its URL, its method and its parsed body.
 */
const readLastRequest = () => {
  const [url, init] = window.fetch.mock.lastCall;
  return { url, method: init?.method ?? 'GET', body: init?.body === undefined ? undefined : JSON.parse(init.body) };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the pedalboards of the member', () => {
  it('lists them', async () => {
    answerFetch({ body: { msg: 'pedalboards of the member', data: [BOARD] } });

    await expect(listBoards()).resolves.toEqual([BOARD]);
    expect(readLastRequest()).toEqual({ url: '/api/me/boards', method: 'GET', body: undefined });
  });

  it('creates one with its name and chain only', async () => {
    answerFetch({ body: { data: BOARD } });

    await expect(createBoard({ name: 'Rig', pedals: CHAIN, accountId: 'x' })).resolves.toEqual(BOARD);
    expect(readLastRequest()).toEqual({ url: '/api/me/boards', method: 'POST', body: { name: 'Rig', pedals: CHAIN } });
  });

  it('changes one, its id escaped in the route', async () => {
    answerFetch({ body: { data: { ...BOARD, isPublic: true } } });

    await expect(updateBoard({ id: 'a/b', changes: { isPublic: true } })).resolves.toMatchObject({ isPublic: true });
    expect(readLastRequest()).toEqual({ url: '/api/me/boards/a%2Fb', method: 'PATCH', body: { isPublic: true } });
  });

  it('deletes one', async () => {
    answerFetch({ body: { msg: 'pedalboard deleted' } });

    await expect(deleteBoard('board-1')).resolves.toBeUndefined();
    expect(readLastRequest()).toEqual({ url: '/api/me/boards/board-1', method: 'DELETE', body: undefined });
  });

  it('imports those of the browser', async () => {
    answerFetch({ body: { data: { added: 1, boards: [BOARD] } } });

    await expect(importBoards([{ name: 'Rig', pedals: CHAIN }])).resolves.toEqual({ added: 1, boards: [BOARD] });
    expect(readLastRequest()).toEqual({
      url: '/api/me/boards/import', method: 'POST', body: { boards: [{ name: 'Rig', pedals: CHAIN }] }
    });
  });

  it.each([[401], [404], [409]])('rejects an answer of status %i with its status', async (status) => {
    answerFetch({ body: { msg: 'no' }, status });

    const error = await updateBoard({ id: 'board-1', changes: { name: 'Rig' } }).catch(caught => caught);

    expect(error).toBeInstanceOf(RequestError);
    expect(error.status).toBe(status);
  });

  it('gives undefined for an answer without data', async () => {
    answerFetch({ body: null });

    await expect(listBoards()).resolves.toBeUndefined();
  });
});

describe('the favourites of the member', () => {
  it('lists them', async () => {
    answerFetch({ body: { data: ['abgate'] } });

    await expect(listFavourites()).resolves.toEqual(['abgate']);
    expect(readLastRequest().url).toBe('/api/me/favourites');
  });

  it('adds and removes one, its id escaped in the route', async () => {
    answerFetch({ body: { data: ['caps autofilter'] } });

    await expect(addFavourite('caps autofilter')).resolves.toEqual(['caps autofilter']);
    expect(readLastRequest()).toEqual({ url: '/api/me/favourites/caps%20autofilter', method: 'PUT', body: undefined });

    await removeFavourite('abgate');
    expect(readLastRequest()).toEqual({ url: '/api/me/favourites/abgate', method: 'DELETE', body: undefined });
  });

  it('imports those of the browser', async () => {
    answerFetch({ body: { data: { added: 2, ids: ['abgate', 'mda-ambience'] } } });

    await expect(importFavourites(['abgate', 'mda-ambience'])).resolves.toEqual({ added: 2, ids: ['abgate', 'mda-ambience'] });
    expect(readLastRequest()).toEqual({
      url: '/api/me/favourites/import', method: 'POST', body: { ids: ['abgate', 'mda-ambience'] }
    });
  });

  it('rejects when the network fails', async () => {
    vi.spyOn(window, 'fetch').mockRejectedValue(new TypeError('offline'));

    await expect(addFavourite('abgate')).rejects.toBeInstanceOf(RequestError);
  });
});

describe('the account of the member', () => {
  const PROFILE = {
    id: 'u1', email: 'lea@example.com', name: 'Léa', image: null, role: 'member'
  };

  it('reads the profile', async () => {
    answerFetch({ body: { msg: 'ok', data: PROFILE } });

    await expect(getProfile()).resolves.toEqual(PROFILE);
    expect(readLastRequest()).toEqual({ url: '/api/me', method: 'GET', body: undefined });
  });

  it('changes the display name', async () => {
    answerFetch({ body: { msg: 'ok', data: { ...PROFILE, name: 'Léa M.' } } });

    await expect(updateDisplayName('Léa M.')).resolves.toMatchObject({ name: 'Léa M.' });
    expect(readLastRequest()).toEqual({ url: '/api/me', method: 'PATCH', body: { name: 'Léa M.' } });
  });

  it('deletes the account, repeating the word of the confirmation', async () => {
    answerFetch({ body: { msg: 'account deleted' } });

    await expect(deleteAccount()).resolves.toBeUndefined();
    expect(readLastRequest()).toEqual({ url: '/api/me', method: 'DELETE', body: { confirmation: 'DELETE' } });
  });

  it('rejects the deletion of the account of the owner', async () => {
    answerFetch({ body: { msg: 'the account of the owner cannot be deleted' }, status: 403 });

    await expect(deleteAccount()).rejects.toMatchObject({ status: 403 });
  });
});
