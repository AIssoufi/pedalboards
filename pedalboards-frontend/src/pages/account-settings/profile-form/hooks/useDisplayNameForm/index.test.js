// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useDisplayNameForm from '.';

// Services
import { MemberService } from '../../../../../services';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { RequestError } from '../../../../../helpers/request.helper';

const PROFILE = {
  id: 'u1', email: 'lea@example.com', name: 'Léa M.', image: null, role: 'member'
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useDisplayNameForm', () => {
  it('starts from the name of the account', () => {
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa' }));

    expect(result.current).toMatchObject({
      name: 'Léa', isSaving: false, isSaved: false, error: ''
    });
  });

  it.each([undefined, null, 42])('starts empty from a name that is not a text (%j)', (initialName) => {
    const { result } = renderHook(() => useDisplayNameForm({ initialName }));

    expect(result.current.name).toBe('');
  });

  it('saves the name without its surrounding spaces, then gives the profile back', async () => {
    const updateDisplayName = vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue(PROFILE);
    const onSaved = vi.fn();
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa', onSaved }));

    act(() => result.current.changeName('  Léa M.  '));
    await act(() => result.current.save());

    expect(updateDisplayName).toHaveBeenCalledWith('Léa M.');
    expect(result.current).toMatchObject({ name: 'Léa M.', isSaved: true, error: '' });
    expect(onSaved).toHaveBeenCalledWith(PROFILE);
  });

  it('keeps the trimmed name when the answer has none', async () => {
    vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue(undefined);
    const onSaved = vi.fn();
    const { result } = renderHook(() => useDisplayNameForm({ initialName: ' Léa ', onSaved }));

    await act(() => result.current.save());

    expect(result.current.name).toBe('Léa');
    expect(onSaved).toHaveBeenCalledWith({ name: 'Léa' });
  });

  it.each(['', '   '])('refuses the blank name %j without a request', async (name) => {
    const updateDisplayName = vi.spyOn(MemberService, 'updateDisplayName');
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa' }));

    act(() => result.current.changeName(name));
    await act(() => result.current.save());

    expect(updateDisplayName).not.toHaveBeenCalled();
    expect(result.current.error).toBe(MESSAGES.NAME_REQUIRED);
  });

  it.each([
    ['a refused name', new RequestError({ message: 'refused', status: 400 }), MESSAGES.NAME_REFUSED],
    ['a failed network', new RequestError({ message: 'offline' }), MESSAGES.SAVE_FAILED]
  ])('tells why %s was not saved, and keeps it in the field', async (description, error, message) => {
    vi.spyOn(MemberService, 'updateDisplayName').mockRejectedValue(error);
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa' }));

    act(() => result.current.changeName('Léa M.'));
    await act(() => result.current.save());

    expect(result.current).toMatchObject({
      name: 'Léa M.', isSaving: false, isSaved: false, error: message
    });
  });

  it('forgets the saved state and the error once the name changes', async () => {
    vi.spyOn(MemberService, 'updateDisplayName').mockResolvedValue(PROFILE);
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa' }));
    await act(() => result.current.save());

    act(() => result.current.changeName(undefined));

    expect(result.current).toMatchObject({ name: '', isSaved: false, error: '' });
  });

  it('saves once while a save runs', async () => {
    let resolve;
    const updateDisplayName = vi.spyOn(MemberService, 'updateDisplayName')
      .mockImplementation(() => new Promise((done) => { resolve = done; }));
    const { result } = renderHook(() => useDisplayNameForm({ initialName: 'Léa' }));

    let first;
    act(() => {
      first = result.current.save();
    });
    expect(result.current.isSaving).toBe(true);
    await act(() => result.current.save());
    await act(async () => {
      resolve(PROFILE);
      await first;
    });

    expect(updateDisplayName).toHaveBeenCalledTimes(1);
    expect(result.current.isSaved).toBe(true);
  });
});
