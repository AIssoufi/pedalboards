// Dependencies
import { act, renderHook, waitFor } from '@testing-library/react';

// Services
import { HiddenBoardService, PedalboardService } from '../../../../services';

// Hooks
import usePublicBoard from '.';

// Constants
import { BOARD_STATUSES } from '../../constants';

// Utils
import { RequestError } from '../../../../helpers/request.helper';

const BOARD = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  description: 'A gate, then a wah.',
  pedals: [{ id: 'abgate', isOn: true }],
  updatedAt: '2026-12-03T10:00:00.000Z',
  author: { name: 'Léa Martin' },
  otherBoards: [{ slug: 'p3xq8m2ka7rt', name: 'Phase lead', pedalCount: 2 }]
};

/**
 * Builds a deferred answer of the API, to answer when the test chooses.
 *
 * @returns {{ promise: Promise<*>, resolve: Function, reject: Function }} The answer.
 */
const deferAnswer = () => {
  const deferred = {};
  deferred.promise = new Promise((resolve, reject) => {
    deferred.resolve = resolve;
    deferred.reject = reject;
  });
  return deferred;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('usePublicBoard', () => {
  it('reads the board of the slug', async () => {
    const spy = vi.spyOn(PedalboardService, 'getPublicBoard').mockResolvedValue({ data: BOARD });
    const { result } = renderHook(() => usePublicBoard({ slug: 'k7mq2x9pa4re' }));

    expect(result.current.status).toBe(BOARD_STATUSES.LOADING);
    expect(result.current.board).toBeNull();
    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

    expect(spy).toHaveBeenCalledWith('k7mq2x9pa4re');
    expect(result.current.board).toEqual(expect.objectContaining({ name: 'Funky wah rig', authorName: 'Léa Martin' }));
  });

  it('tells a board that the API does not give', async () => {
    vi.spyOn(PedalboardService, 'getPublicBoard').mockRejectedValue(new RequestError({ message: 'gone', status: 404 }));
    const { result } = renderHook(() => usePublicBoard({ slug: 'k7mq2x9pa4re' }));

    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.NOT_FOUND));
    expect(result.current.board).toBeNull();
  });

  it.each([
    ['a refused request', () => Promise.reject(new RequestError({ message: 'down', status: 503 }))],
    ['a network failure', () => Promise.reject(new TypeError('offline'))],
    ['an answer without a board', () => Promise.resolve({ data: { name: 'No slug' } })],
    ['an empty answer', () => Promise.resolve(null)]
  ])('fails on %s, then reads the board again on demand', async (_, answer) => {
    const spy = vi.spyOn(PedalboardService, 'getPublicBoard').mockImplementationOnce(answer);
    spy.mockResolvedValue({ data: BOARD });
    const { result } = renderHook(() => usePublicBoard({ slug: 'k7mq2x9pa4re' }));

    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.FAILED));
    act(() => result.current.reload());

    expect(result.current.status).toBe(BOARD_STATUSES.LOADING);
    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('reads the board of a new slug, and ignores the late answer of the previous one', async () => {
    const first = deferAnswer();
    vi.spyOn(PedalboardService, 'getPublicBoard')
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({ data: { ...BOARD, slug: 'p3xq8m2ka7rt', name: 'Phase lead' } });
    const { result, rerender } = renderHook(({ slug }) => usePublicBoard({ slug }), { initialProps: { slug: 'k7mq2x9pa4re' } });

    rerender({ slug: 'p3xq8m2ka7rt' });
    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));
    await act(async () => {
      first.resolve({ data: BOARD });
      await first.promise;
    });

    expect(result.current.board.name).toBe('Phase lead');
  });

  it('shows no board of a previous slug while the new one loads', async () => {
    const second = deferAnswer();
    vi.spyOn(PedalboardService, 'getPublicBoard')
      .mockResolvedValueOnce({ data: BOARD })
      .mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook(({ slug }) => usePublicBoard({ slug }), { initialProps: { slug: 'k7mq2x9pa4re' } });
    await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

    rerender({ slug: 'p3xq8m2ka7rt' });

    expect(result.current.status).toBe(BOARD_STATUSES.LOADING);
    expect(result.current.board).toBeNull();
  });

  describe('for the owner', () => {
    const HIDDEN = { ...BOARD, isHidden: true, hiddenReason: 'Spam.', isOwnBoard: false };

    it('reads the board on the route of the owner, hidden boards included', async () => {
      const publicRead = vi.spyOn(PedalboardService, 'getPublicBoard');
      const ownerRead = vi.spyOn(HiddenBoardService, 'getBoard').mockResolvedValue({ data: HIDDEN });
      const { result } = renderHook(() => usePublicBoard({ slug: 'k7mq2x9pa4re', isOwner: true }));

      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

      expect(ownerRead).toHaveBeenCalledWith('k7mq2x9pa4re');
      expect(publicRead).not.toHaveBeenCalled();
      expect(result.current.board).toMatchObject({ isHidden: true, hiddenReason: 'Spam.' });
    });

    it('keeps the board that anyone sees while the owner reads it again, then shows theirs', async () => {
      const ownerAnswer = deferAnswer();
      vi.spyOn(PedalboardService, 'getPublicBoard').mockResolvedValue({ data: BOARD });
      vi.spyOn(HiddenBoardService, 'getBoard').mockReturnValue(ownerAnswer.promise);
      const { result, rerender } = renderHook(({ isOwner }) => usePublicBoard({ slug: 'k7mq2x9pa4re', isOwner }), {
        initialProps: { isOwner: false }
      });
      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

      rerender({ isOwner: true });

      expect(result.current.status).toBe(BOARD_STATUSES.READY);
      expect(result.current.board.isHidden).toBe(false);
      expect(result.current.isOwnerView).toBe(false);

      await act(async () => {
        ownerAnswer.resolve({ data: { ...BOARD, isHidden: false, isOwnBoard: false } });
        await ownerAnswer.promise;
      });

      expect(result.current.board).toMatchObject({ name: 'Funky wah rig', isOwnBoard: false });
      expect(result.current.isOwnerView).toBe(true);
    });

    it('waits for the owner before telling a missing board, and drops their board once they are gone', async () => {
      vi.spyOn(PedalboardService, 'getPublicBoard').mockRejectedValue(new RequestError({ message: 'gone', status: 404 }));
      vi.spyOn(HiddenBoardService, 'getBoard').mockResolvedValue({ data: HIDDEN });
      const { result, rerender } = renderHook(({ isOwner }) => usePublicBoard({ slug: 'k7mq2x9pa4re', isOwner }), {
        initialProps: { isOwner: false }
      });
      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.NOT_FOUND));

      rerender({ isOwner: true });

      expect(result.current.status).toBe(BOARD_STATUSES.LOADING);
      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

      rerender({ isOwner: false });

      expect(result.current.status).toBe(BOARD_STATUSES.LOADING);
      expect(result.current.board).toBeNull();
      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.NOT_FOUND));
    });

    it('shows the board that the API gave back after a change, for its own slug only', async () => {
      vi.spyOn(HiddenBoardService, 'getBoard').mockResolvedValue({ data: BOARD });
      const { result } = renderHook(() => usePublicBoard({ slug: 'k7mq2x9pa4re', isOwner: true }));
      await waitFor(() => expect(result.current.status).toBe(BOARD_STATUSES.READY));

      act(() => result.current.replaceBoard(HIDDEN));

      expect(result.current.board).toMatchObject({ isHidden: true, hiddenReason: 'Spam.' });

      act(() => result.current.replaceBoard({ ...HIDDEN, slug: 'p3xq8m2ka7rt', name: 'Other' }));
      act(() => result.current.replaceBoard(null));

      expect(result.current.board).toMatchObject({ name: 'Funky wah rig', isHidden: true });
    });
  });
});
