// Dependencies
import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { Provider } from 'react-redux';

// Redux
import setupStore from '../../../../redux/store';

// Hooks
import useBoardCopy from '.';

// Constants
import { ACCOUNT_STATUS } from '../../../../redux/account/constants';
import { COPY_OUTCOMES } from '../../constants';

// Utils
import { jsonResponse } from '../../../../test-utils/fetch';

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }];
const MEMBER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa', image: null, role: 'member'
};
const COPIED_BOARD = {
  id: 'board-9', name: 'Funky wah rig', pedals: CHAIN, description: '', isPublic: false, slug: 'p3xq8m2ka7rt'
};

/**
 * Renders the hook in a store whose member is signed in.
 *
 * @returns The store and the result of the hook.
 */
const renderCopy = () => {
  const store = setupStore({ preloadedState: { account: { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER } } });
  const wrapper = ({ children }) => createElement(Provider, { store }, children);
  return { store, ...renderHook(() => useBoardCopy(), { wrapper }) };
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

/**
 * Copies a board with the hook.
 *
 * @param {Object} params
 * @param {Object} params.result - Result of the hook.
 * @param {Object} [params.board] - Board to copy.
 * @returns {Promise<string | null>} The outcome.
 */
const copyBoard = async ({ result, board = { name: 'Funky wah rig', pedals: CHAIN } }) => {
  let outcome;
  await act(async () => {
    outcome = await result.current.copy(board);
  });
  return outcome;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBoardCopy', () => {
  it('adds the board to the account, with its name and its chain', async () => {
    answerFetches(jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }));
    const { result } = renderCopy();

    const outcome = await copyBoard({ result });

    expect(outcome).toBe(COPY_OUTCOMES.COPIED);
    expect(sentRequests()).toEqual(['POST /api/me/boards']);
    expect(JSON.parse(window.fetch.mock.calls[0][1].body)).toEqual({ name: 'Funky wah rig', pedals: CHAIN });
    expect(result.current.isCopying).toBe(false);
  });

  it.each([[{ name: '  ', pedals: CHAIN }], [{ pedals: CHAIN }]])('names a nameless board %j by the default name', async (board) => {
    answerFetches(jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }));
    const { result } = renderCopy();

    await copyBoard({ result, board });

    expect(JSON.parse(window.fetch.mock.calls[0][1].body).name).toBe('My pedalboard');
  });

  it('copies an empty chain for a board without pedals', async () => {
    answerFetches(jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }));
    const { result } = renderCopy();

    await copyBoard({ result, board: null });

    expect(JSON.parse(window.fetch.mock.calls[0][1].body)).toEqual({ name: 'My pedalboard', pedals: [] });
  });

  it.each([
    [409, COPY_OUTCOMES.ACCOUNT_FULL],
    [503, COPY_OUTCOMES.FAILED],
    [400, COPY_OUTCOMES.FAILED]
  ])('tells a refusal of status %i apart', async (status, expected) => {
    answerFetches(jsonResponse({ body: { msg: 'no' }, status }));
    const { result } = renderCopy();

    expect(await copyBoard({ result })).toBe(expected);
  });

  it('reads the session again when it ended', async () => {
    answerFetches(jsonResponse({ body: { msg: 'sign in' }, status: 401 }), jsonResponse({ body: null }));
    const { store, result } = renderCopy();

    const outcome = await copyBoard({ result });

    expect(outcome).toBe(COPY_OUTCOMES.SESSION_ENDED);
    expect(sentRequests()).toEqual(['POST /api/me/boards', 'GET /api/auth/get-session']);
    expect(store.getState().account.status).toBe(ACCOUNT_STATUS.SIGNED_OUT);
  });

  it('tells a network failure', async () => {
    answerFetches();
    const { result } = renderCopy();

    expect(await copyBoard({ result })).toBe(COPY_OUTCOMES.FAILED);
  });

  it('runs one copy at a time', async () => {
    let answer;
    vi.spyOn(window, 'fetch').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const { result } = renderCopy();

    let first;
    let second;
    await act(async () => {
      first = result.current.copy({ name: 'Rig', pedals: CHAIN });
      second = await result.current.copy({ name: 'Rig', pedals: CHAIN });
    });

    expect(second).toBeNull();
    expect(result.current.isCopying).toBe(true);

    await act(async () => {
      answer(jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }));
      await first;
    });

    expect(await first).toBe(COPY_OUTCOMES.COPIED);
    expect(window.fetch).toHaveBeenCalledTimes(1);
    expect(result.current.isCopying).toBe(false);
  });
});
