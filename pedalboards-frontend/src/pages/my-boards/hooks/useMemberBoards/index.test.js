// Dependencies
import { act, renderHook, waitFor } from '@testing-library/react';

// Hooks
import useMemberBoards from '.';

// Constants
import { IMPORT_OUTCOMES, LIST_STATUSES } from '../../constants';

// Utils
import { jsonResponse } from '../../../../test-utils/fetch';

const CHAIN = [{ id: 'abgate', isOn: true }];
const RIG = {
  id: 'board-1', name: 'Rig', pedals: CHAIN, isPublic: false, slug: 'k7mq2x9pa4re', updatedAt: '2026-12-03T10:00:00.000Z'
};
const CRUNCH = { ...RIG, id: 'board-2', name: 'Crunch', slug: 'p4re9xk7mq2a' };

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
 * Renders the hook once the list answered.
 *
 * @param {...Object} answers - Answers of the list, then of the actions.
 * @returns The result of the hook.
 */
const renderReady = async (...answers) => {
  answerFetches(jsonResponse({ body: { data: [RIG, CRUNCH] } }), ...answers);
  const rendered = renderHook(() => useMemberBoards({ isEnabled: true }));
  await waitFor(() => expect(rendered.result.current.status).toBe(LIST_STATUSES.READY));
  return rendered;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useMemberBoards', () => {
  it('reads the pedalboards of the member', async () => {
    const { result } = await renderReady();

    expect(result.current.boards).toEqual([RIG, CRUNCH]);
    expect(window.fetch).toHaveBeenCalledWith('/api/me/boards', undefined);
  });

  it('reads nothing until it is enabled', () => {
    answerFetches();
    const { result } = renderHook(() => useMemberBoards({ isEnabled: false }));

    expect(result.current.status).toBe(LIST_STATUSES.LOADING);
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('tells a failed read, then reads again', async () => {
    answerFetches(jsonResponse({ body: { msg: 'down' }, status: 503 }), jsonResponse({ body: { data: [RIG] } }));
    const { result } = renderHook(() => useMemberBoards({ isEnabled: true }));
    await waitFor(() => expect(result.current.status).toBe(LIST_STATUSES.FAILED));

    act(() => result.current.reload());

    expect(result.current.status).toBe(LIST_STATUSES.LOADING);
    await waitFor(() => expect(result.current.boards).toEqual([RIG]));
  });

  it('reads an answer that is not a list as no pedalboard', async () => {
    answerFetches(jsonResponse({ body: { data: 'none' } }));
    const { result } = renderHook(() => useMemberBoards({ isEnabled: true }));

    await waitFor(() => expect(result.current.status).toBe(LIST_STATUSES.READY));
    expect(result.current.boards).toEqual([]);
  });

  describe('toggleVisibility', () => {
    it('makes a pedalboard public in its place', async () => {
      const { result } = await renderReady(jsonResponse({ body: { data: { ...RIG, isPublic: true, updatedAt: '2026-12-05T10:00:00.000Z' } } }));

      let isDone;
      await act(async () => {
        isDone = await result.current.toggleVisibility(RIG);
      });

      expect(isDone).toBe(true);
      expect(result.current.boards.map(board => [board.id, board.isPublic])).toEqual([['board-1', true], ['board-2', false]]);
      expect(JSON.parse(window.fetch.mock.calls[1][1].body)).toEqual({ isPublic: true });
      expect(result.current.busyIds).toEqual([]);
    });

    it('marks the pedalboard busy, and ignores a click meanwhile', async () => {
      let answer;
      const { result } = await renderReady();
      window.fetch.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));

      let first;
      act(() => {
        first = result.current.toggleVisibility(RIG);
      });
      expect(result.current.busyIds).toEqual(['board-1']);
      let second;
      await act(async () => {
        second = await result.current.toggleVisibility(RIG);
      });
      await act(async () => {
        answer(jsonResponse({ body: { data: { ...RIG, isPublic: true } } }));
        await first;
      });

      expect(second).toBeNull();
      expect(result.current.busyIds).toEqual([]);
    });

    it('tells a failure, and drops a pedalboard that is gone', async () => {
      const { result } = await renderReady(jsonResponse({ body: { msg: 'down' }, status: 503 }), jsonResponse({ body: { msg: 'gone' }, status: 404 }));

      let first;
      let second;
      await act(async () => {
        first = await result.current.toggleVisibility(RIG);
      });
      expect(result.current.boards).toHaveLength(2);
      await act(async () => {
        second = await result.current.toggleVisibility(RIG);
      });

      expect([first, second]).toEqual([false, false]);
      expect(result.current.boards).toEqual([CRUNCH]);
    });
  });

  describe('removeBoard', () => {
    it('deletes a pedalboard, or drops one already gone', async () => {
      const { result } = await renderReady(jsonResponse({ body: { msg: 'deleted' } }), jsonResponse({ body: { msg: 'gone' }, status: 404 }));

      let results = [];
      await act(async () => {
        results = [await result.current.removeBoard(RIG), await result.current.removeBoard(CRUNCH)];
      });

      expect(results).toEqual([true, true]);
      expect(result.current.boards).toEqual([]);
      expect(window.fetch.mock.calls[1]).toEqual(['/api/me/boards/board-1', { method: 'DELETE', headers: {}, body: undefined }]);
    });

    it('keeps a pedalboard that could not be deleted', async () => {
      const { result } = await renderReady(jsonResponse({ body: { msg: 'down' }, status: 503 }));

      let isGone;
      await act(async () => {
        isGone = await result.current.removeBoard(RIG);
      });

      expect(isGone).toBe(false);
      expect(result.current.boards).toHaveLength(2);
    });
  });

  describe('importBoard', () => {
    const browserBoard = { name: ' Practice ', pedals: CHAIN, accountId: null };
    const practice = { ...RIG, id: 'board-3', name: 'Practice' };

    it('adds the board of the browser by its shown name, then gives the id of its copy', async () => {
      const { result } = await renderReady(jsonResponse({ body: { data: { added: 1, boards: [practice, RIG, CRUNCH] } } }));

      let answer;
      await act(async () => {
        answer = await result.current.importBoard(browserBoard);
      });

      expect(answer).toEqual({ outcome: IMPORT_OUTCOMES.IMPORTED, id: 'board-3' });
      expect(JSON.parse(window.fetch.mock.calls[1][1].body)).toEqual({ boards: [{ name: 'Practice', pedals: CHAIN }] });
      expect(result.current.boards).toEqual([practice, RIG, CRUNCH]);
    });

    it.each([
      [jsonResponse({ body: { msg: 'full' }, status: 409 }), IMPORT_OUTCOMES.FULL],
      [jsonResponse({ body: { msg: 'down' }, status: 503 }), IMPORT_OUTCOMES.FAILED]
    ])('tells a refusal', async (failure, outcome) => {
      const { result } = await renderReady(failure);

      let answer;
      await act(async () => {
        answer = await result.current.importBoard(browserBoard);
      });

      expect(answer).toEqual({ outcome });
      expect(result.current.boards).toEqual([RIG, CRUNCH]);
    });
  });
});
