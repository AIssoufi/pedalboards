// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useBoardHiding from '.';

// Services
import { HiddenBoardService } from '../../../../services';

// Constants
import { HIDING_ERRORS, HIDING_MESSAGES } from '../../constants';

// Utils
import { RequestError } from '../../../../helpers/request.helper';

const SLUG = 'k7mq2x9pa4re';
const HIDDEN = { slug: SLUG, isHidden: true, hiddenReason: 'Spam.' };

/**
 * Renders the hook with a spy for the board changed.
 *
 * @param {string} [slug] - Slug of the board.
 * @returns The result of the hook, and the spy.
 */
const renderHiding = (slug = SLUG) => {
  const onChanged = vi.fn();
  const rendered = renderHook(props => useBoardHiding({ slug: props.slug, onChanged }), { initialProps: { slug } });
  return { ...rendered, onChanged };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBoardHiding', () => {
  it('opens the window with an empty reason, and closes it on cancel', () => {
    const { result } = renderHiding();

    act(() => result.current.openDialog());

    expect(result.current.dialog).toEqual({ reason: '', isBusy: false, error: '' });

    act(() => result.current.cancel());

    expect(result.current.dialog).toBeNull();
  });

  it('hides the board with the reason trimmed, hands the board over, and tells it', async () => {
    const setHidden = vi.spyOn(HiddenBoardService, 'setHidden').mockResolvedValue({ data: HIDDEN });
    const { result, onChanged } = renderHiding();
    act(() => result.current.openDialog());
    act(() => result.current.changeReason('  Spam.  '));

    await act(() => result.current.hide());

    expect(setHidden).toHaveBeenCalledWith({ slug: SLUG, isHidden: true, reason: 'Spam.' });
    expect(onChanged).toHaveBeenCalledWith(HIDDEN);
    expect(result.current.dialog).toBeNull();
    expect(result.current.message).toBe(HIDING_MESSAGES.HIDDEN);
    expect(result.current.changeCount).toBe(1);
  });

  it.each([['no reason', ''], ['a reason of spaces', '   ']])('sends nothing with %s', async (description, reason) => {
    const setHidden = vi.spyOn(HiddenBoardService, 'setHidden');
    const { result } = renderHiding();
    act(() => result.current.openDialog());
    act(() => result.current.changeReason(reason));

    await act(() => result.current.hide());

    expect(setHidden).not.toHaveBeenCalled();
    expect(result.current.dialog.isBusy).toBe(false);
  });

  it.each([
    ['a board gone', new RequestError({ message: 'gone', status: 404 }), HIDING_ERRORS.GONE],
    ['a refused reason', new RequestError({ message: 'refused', status: 400 }), HIDING_ERRORS.REASON_REFUSED],
    ['a failed network', new TypeError('offline'), HIDING_ERRORS.HIDE_FAILED]
  ])('keeps the window open with the reason after %s', async (description, error, message) => {
    vi.spyOn(HiddenBoardService, 'setHidden').mockRejectedValue(error);
    const { result, onChanged } = renderHiding();
    act(() => result.current.openDialog());
    act(() => result.current.changeReason('Spam.'));

    await act(() => result.current.hide());

    expect(result.current.dialog).toEqual({ reason: 'Spam.', isBusy: false, error: message });
    expect(onChanged).not.toHaveBeenCalled();

    act(() => result.current.changeReason('Spam, again.'));

    expect(result.current.dialog.error).toBe('');
  });

  it('hides once, and cannot be cancelled meanwhile', async () => {
    let answer;
    const setHidden = vi.spyOn(HiddenBoardService, 'setHidden').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const { result } = renderHiding();
    act(() => result.current.openDialog());
    act(() => result.current.changeReason('Spam.'));

    let hiding;
    act(() => {
      hiding = result.current.hide();
    });
    await act(() => result.current.hide());
    await act(() => result.current.show());
    act(() => result.current.cancel());

    expect(setHidden).toHaveBeenCalledTimes(1);
    expect(result.current.dialog.isBusy).toBe(true);

    await act(async () => {
      answer({ data: HIDDEN });
      await hiding;
    });

    expect(result.current.dialog).toBeNull();
  });

  it('shows the board again, hands it over, and tells it', async () => {
    const setHidden = vi.spyOn(HiddenBoardService, 'setHidden').mockResolvedValue({ data: { ...HIDDEN, isHidden: false } });
    const { result, onChanged } = renderHiding();

    await act(() => result.current.show());

    expect(setHidden).toHaveBeenCalledWith({ slug: SLUG, isHidden: false });
    expect(onChanged).toHaveBeenCalledWith({ ...HIDDEN, isHidden: false });
    expect(result.current.isShowing).toBe(false);
    expect(result.current.message).toBe(HIDING_MESSAGES.SHOWN);
  });

  it('tells a failed showing, and forgets it on another board', async () => {
    vi.spyOn(HiddenBoardService, 'setHidden').mockRejectedValue(new RequestError({ message: 'down', status: 503 }));
    const { result, rerender } = renderHiding();

    await act(() => result.current.show());

    expect(result.current.showError).toBe(HIDING_ERRORS.SHOW_FAILED);

    rerender({ slug: 'p3xq8m2ka7rt' });

    expect(result.current.showError).toBe('');
    expect(result.current.message).toBe('');
    expect(result.current.changeCount).toBe(0);
  });

  it('reads a reason that is not a text as empty, does nothing while closed, and works without a callback', async () => {
    vi.spyOn(HiddenBoardService, 'setHidden').mockResolvedValue(undefined);
    const { result } = renderHook(() => useBoardHiding({ slug: SLUG }));

    act(() => result.current.changeReason('Spam.'));
    await act(() => result.current.hide());

    expect(result.current.dialog).toBeNull();

    act(() => result.current.openDialog());
    act(() => result.current.changeReason(42));

    expect(result.current.dialog.reason).toBe('');

    act(() => result.current.changeReason('Spam.'));
    await act(() => result.current.hide());

    expect(result.current.dialog).toBeNull();
    expect(result.current.changeCount).toBe(1);
  });
});
