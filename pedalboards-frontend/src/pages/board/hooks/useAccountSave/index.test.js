// Dependencies
import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { Provider } from 'react-redux';

// Redux
import setupStore from '../../../../redux/store';
import { selectBoard } from '../../../../redux/board/slice';

// Hooks
import useAccountSave from '.';

// Constants
import { ACCOUNT_STATUS } from '../../../../redux/account/constants';
import { SAVE_OUTCOMES } from '../../constants';

// Utils
import { jsonResponse } from '../../../../test-utils/fetch';

const CHAIN = [{ id: 'abgate', isOn: true }];
const MEMBER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa', image: null, role: 'member'
};
const SAVED_BOARD = {
  id: 'board-1', name: 'Rig', pedals: CHAIN, description: '', isPublic: false, slug: 'k7mq2x9pa4re'
};

/**
 * Renders the hook in a store whose member is signed in.
 *
 * @param {Object} [board] - Board of the browser.
 * @returns The store and the result of the hook.
 */
const renderSave = (board = { name: 'Rig', pedals: CHAIN, accountId: null }) => {
  const store = setupStore({
    preloadedState: { account: { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER }, board }
  });
  const wrapper = ({ children }) => createElement(Provider, { store }, children);
  return { store, ...renderHook(() => useAccountSave(), { wrapper }) };
};

/**
 * Answers the fetches in their order, then rejects the others.
 *
 * @param {...Object} answers - Answers of fetch.
 */
const answerFetches = (...answers) => {
  const spy = vi.spyOn(window, 'fetch');
  answers.forEach(answer => spy.mockResolvedValueOnce(answer));
  spy.mockRejectedValue(new TypeError('offline'));
};

/**
 * Lists the methods and URLs of the requests sent.
 *
 * @returns {string[]} Such as `POST /api/me/boards`.
 */
const sentRequests = () => window.fetch.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${url}`);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAccountSave', () => {
  it('adds a board that has no account copy, then links it', async () => {
    answerFetches(jsonResponse({ body: { data: SAVED_BOARD }, status: 201 }));
    const { store, result } = renderSave({ name: '  ', pedals: CHAIN, accountId: null });

    let outcome;
    await act(async () => {
      outcome = await result.current.save(selectBoard(store.getState()));
    });

    expect(outcome).toBe(SAVE_OUTCOMES.SAVED_TO_ACCOUNT);
    expect(sentRequests()).toEqual(['POST /api/me/boards']);
    expect(JSON.parse(window.fetch.mock.calls[0][1].body)).toEqual({ name: 'My pedalboard', pedals: CHAIN });
    expect(selectBoard(store.getState()).accountId).toBe('board-1');
    expect(result.current.isSaving).toBe(false);
  });

  it('changes the account copy of a linked board', async () => {
    answerFetches(jsonResponse({ body: { data: SAVED_BOARD } }));
    const { store, result } = renderSave({ name: 'Rig', pedals: CHAIN, accountId: 'board-1' });

    await act(async () => {
      await result.current.save(selectBoard(store.getState()));
    });

    expect(sentRequests()).toEqual(['PATCH /api/me/boards/board-1']);
  });

  it('adds a new copy when the linked one was deleted', async () => {
    answerFetches(
      jsonResponse({ body: { msg: 'pedalboard not found' }, status: 404 }),
      jsonResponse({ body: { data: { ...SAVED_BOARD, id: 'board-2' } }, status: 201 })
    );
    const { store, result } = renderSave({ name: 'Rig', pedals: CHAIN, accountId: 'board-1' });

    await act(async () => {
      await result.current.save(selectBoard(store.getState()));
    });

    expect(sentRequests()).toEqual(['PATCH /api/me/boards/board-1', 'POST /api/me/boards']);
    expect(selectBoard(store.getState()).accountId).toBe('board-2');
  });

  it.each([
    [409, SAVE_OUTCOMES.ACCOUNT_FULL],
    [503, SAVE_OUTCOMES.ACCOUNT_FAILED],
    [400, SAVE_OUTCOMES.ACCOUNT_FAILED]
  ])('tells a refusal of status %i apart, and keeps the board unlinked', async (status, expected) => {
    answerFetches(jsonResponse({ body: { msg: 'no' }, status }));
    const { store, result } = renderSave();

    let outcome;
    await act(async () => {
      outcome = await result.current.save(selectBoard(store.getState()));
    });

    expect(outcome).toBe(expected);
    expect(selectBoard(store.getState()).accountId).toBeNull();
  });

  it('reads the session again when it ended', async () => {
    answerFetches(jsonResponse({ body: { msg: 'sign in' }, status: 401 }), jsonResponse({ body: null }));
    const { store, result } = renderSave();

    let outcome;
    await act(async () => {
      outcome = await result.current.save(selectBoard(store.getState()));
    });

    expect(outcome).toBe(SAVE_OUTCOMES.SESSION_ENDED);
    expect(sentRequests()).toEqual(['POST /api/me/boards', 'GET /api/auth/get-session']);
    expect(store.getState().account.status).toBe(ACCOUNT_STATUS.SIGNED_OUT);
  });

  it('tells a network failure', async () => {
    answerFetches();
    const { store, result } = renderSave();

    let outcome;
    await act(async () => {
      outcome = await result.current.save(selectBoard(store.getState()));
    });

    expect(outcome).toBe(SAVE_OUTCOMES.ACCOUNT_FAILED);
  });

  it('runs one save at a time', async () => {
    let answer;
    vi.spyOn(window, 'fetch').mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const { store, result } = renderSave();

    let first;
    let second;
    act(() => {
      first = result.current.save(selectBoard(store.getState()));
    });
    expect(result.current.isSaving).toBe(true);
    await act(async () => {
      second = await result.current.save(selectBoard(store.getState()));
    });
    await act(async () => {
      answer(jsonResponse({ body: { data: SAVED_BOARD }, status: 201 }));
      await first;
    });

    expect(second).toBeNull();
    expect(window.fetch).toHaveBeenCalledTimes(1);
    expect(result.current.isSaving).toBe(false);
  });
});
