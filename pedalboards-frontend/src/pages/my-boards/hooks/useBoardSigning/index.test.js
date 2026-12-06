// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useBoardSigning from '.';

// Services
import { MemberService } from '../../../../services';

// Constants
import { NAME_SAVE_MESSAGES } from '../../../../utils/display-name/constants';

// Utils
import { RequestError } from '../../../../helpers/request.helper';

const RIG = { id: 'board-1', name: 'Rig', isPublic: false };

/**
 * Renders the hook with spies for its callbacks.
 *
 * @returns The result of the hook, and the spies.
 */
const renderSigning = () => {
  const onRenamed = vi.fn();
  const onSigned = vi.fn();
  const rendered = renderHook(() => useBoardSigning({ onRenamed, onSigned }));
  return { ...rendered, onRenamed, onSigned };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBoardSigning', () => {
  it('opens on a pedalboard with an empty name, and closes on cancel', () => {
    const { result, onSigned } = renderSigning();

    act(() => result.current.open(RIG));

    expect(result.current.signing).toEqual({
      board: RIG, name: '', isBusy: false, error: ''
    });

    act(() => result.current.cancel());

    expect(result.current.signing).toBeNull();
    expect(onSigned).not.toHaveBeenCalled();
  });

  it.each([['an empty name', ''], ['a name of spaces', '   ']])('makes the board public with %s, without saving a name', async (description, name) => {
    const update = vi.spyOn(MemberService, 'updateDisplayName');
    const { result, onRenamed, onSigned } = renderSigning();
    act(() => result.current.open(RIG));
    act(() => result.current.changeName(name));

    await act(() => result.current.confirm());

    expect(update).not.toHaveBeenCalled();
    expect(onRenamed).not.toHaveBeenCalled();
    expect(onSigned).toHaveBeenCalledWith(RIG);
    expect(result.current.signing).toBeNull();
  });

  it('saves the typed name first, then makes the board public', async () => {
    const update = vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue({ name: 'Léa M.' });
    const { result, onRenamed, onSigned } = renderSigning();
    act(() => result.current.open(RIG));
    act(() => result.current.changeName('  Léa M.  '));

    await act(() => result.current.confirm());

    expect(update).toHaveBeenCalledWith('Léa M.');
    expect(onRenamed).toHaveBeenCalledWith('Léa M.');
    expect(onSigned).toHaveBeenCalledWith(RIG);
    expect(result.current.signing).toBeNull();
  });

  it('keeps the typed name when the API gives no profile back', async () => {
    vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue(undefined);
    const { result, onRenamed } = renderSigning();
    act(() => result.current.open(RIG));
    act(() => result.current.changeName('Léa'));

    await act(() => result.current.confirm());

    expect(onRenamed).toHaveBeenCalledWith('Léa');
  });

  it.each([
    ['a refused name', new RequestError({ message: 'refused', status: 400 }), NAME_SAVE_MESSAGES.NAME_REFUSED],
    ['a failed network', new RequestError({ message: 'offline' }), NAME_SAVE_MESSAGES.SAVE_FAILED]
  ])('stays open with the reason after %s, and leaves the board private', async (description, error, message) => {
    vi.spyOn(MemberService, 'updateDisplayName').mockRejectedValue(error);
    const { result, onRenamed, onSigned } = renderSigning();
    act(() => result.current.open(RIG));
    act(() => result.current.changeName('Léa'));

    await act(() => result.current.confirm());

    expect(result.current.signing).toEqual({
      board: RIG, name: 'Léa', isBusy: false, error: message
    });
    expect(onRenamed).not.toHaveBeenCalled();
    expect(onSigned).not.toHaveBeenCalled();

    act(() => result.current.changeName('Léa M.'));

    expect(result.current.signing.error).toBe('');
  });

  it('saves once, and cannot be cancelled while the name is being saved', async () => {
    let answer;
    const update = vi.spyOn(MemberService, 'updateDisplayName').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const { result, onSigned } = renderSigning();
    act(() => result.current.open(RIG));
    act(() => result.current.changeName('Léa'));

    let saving;
    act(() => {
      saving = result.current.confirm();
    });
    await act(() => result.current.confirm());
    act(() => result.current.cancel());

    expect(update).toHaveBeenCalledTimes(1);
    expect(result.current.signing.isBusy).toBe(true);

    await act(async () => {
      answer({ name: 'Léa' });
      await saving;
    });

    expect(onSigned).toHaveBeenCalledTimes(1);
    expect(result.current.signing).toBeNull();
  });

  it.each([
    ['confirms', hook => hook.confirm()],
    ['takes a name', hook => hook.changeName('Léa')],
    ['opens without a board', hook => hook.open(undefined)]
  ])('does nothing when it %s while closed', async (description, runAction) => {
    const { result, onSigned } = renderSigning();

    await act(async () => {
      await runAction(result.current);
    });

    expect(result.current.signing).toBeNull();
    expect(onSigned).not.toHaveBeenCalled();
  });

  it('reads a name that is not a text as empty, and works without callbacks', async () => {
    const { result } = renderHook(() => useBoardSigning());
    act(() => result.current.open(RIG));
    act(() => result.current.changeName(42));

    expect(result.current.signing.name).toBe('');

    await act(() => result.current.confirm());

    expect(result.current.signing).toBeNull();
  });
});
