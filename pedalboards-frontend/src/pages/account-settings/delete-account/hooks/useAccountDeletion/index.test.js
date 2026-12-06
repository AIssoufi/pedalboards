// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useAccountDeletion from '.';

// Services
import { MemberService } from '../../../../../services';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { RequestError } from '../../../../../helpers/request.helper';

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Renders the hook, its dialog open and the word typed.
 *
 * @param {Object} [params]
 * @param {() => void} [params.onDeleted] - Called once deleted.
 * @param {string} [params.typed] - Text of the field.
 * @returns The result of the hook.
 */
const renderOpen = ({ onDeleted, typed = 'DELETE' } = {}) => {
  const rendered = renderHook(() => useAccountDeletion({ onDeleted }));
  act(() => rendered.result.current.open());
  act(() => rendered.result.current.changeTyped(typed));
  return rendered;
};

describe('useAccountDeletion', () => {
  it('starts closed, then opens with an empty field', () => {
    const { result } = renderHook(() => useAccountDeletion({}));
    expect(result.current).toMatchObject({ isOpen: false, typed: '', canDelete: false });

    act(() => result.current.open());

    expect(result.current).toMatchObject({
      isOpen: true, typed: '', canDelete: false, isBusy: false, error: ''
    });
  });

  it('deletes the account once the word is typed, then closes', async () => {
    const deleteAccount = vi.spyOn(MemberService, 'deleteAccount').mockResolvedValue(undefined);
    const onDeleted = vi.fn();
    const { result } = renderOpen({ onDeleted, typed: ' DELETE ' });

    expect(result.current.canDelete).toBe(true);
    await act(() => result.current.confirm());

    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(result.current.isOpen).toBe(false);
  });

  it.each(['delete', 'DEL', ''])('deletes nothing for %j', async (typed) => {
    const deleteAccount = vi.spyOn(MemberService, 'deleteAccount');
    const { result } = renderOpen({ typed });

    await act(() => result.current.confirm());

    expect(deleteAccount).not.toHaveBeenCalled();
    expect(result.current.isOpen).toBe(true);
  });

  it.each([
    ['the owner', 403, MESSAGES.OWNER_REFUSED],
    ['a failed network', undefined, MESSAGES.DELETE_FAILED]
  ])('keeps the dialog open and tells why for %s', async (description, status, message) => {
    vi.spyOn(MemberService, 'deleteAccount').mockRejectedValue(new RequestError({ message: 'refused', status }));
    const onDeleted = vi.fn();
    const { result } = renderOpen({ onDeleted });

    await act(() => result.current.confirm());

    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ isOpen: true, isBusy: false, error: message });
  });

  it('forgets the error once the field changes', async () => {
    vi.spyOn(MemberService, 'deleteAccount').mockRejectedValue(new RequestError({ message: 'offline' }));
    const { result } = renderOpen();
    await act(() => result.current.confirm());

    act(() => result.current.changeTyped(undefined));

    expect(result.current).toMatchObject({ typed: '', error: '' });
  });

  it('deletes once and stays open while the deletion runs', async () => {
    let resolve;
    const deleteAccount = vi.spyOn(MemberService, 'deleteAccount')
      .mockImplementation(() => new Promise((done) => { resolve = done; }));
    const { result } = renderOpen();

    let running;
    act(() => {
      running = result.current.confirm();
    });
    expect(result.current.isBusy).toBe(true);
    act(() => result.current.close());
    await act(() => result.current.confirm());
    expect(result.current.isOpen).toBe(true);
    await act(async () => {
      resolve();
      await running;
    });

    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(result.current.isOpen).toBe(false);
  });

  it('closes and empties the field', () => {
    const { result } = renderOpen();

    act(() => result.current.close());

    expect(result.current).toMatchObject({ isOpen: false, typed: '' });
  });
});
