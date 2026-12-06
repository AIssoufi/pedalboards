// Dependencies
import { act, renderHook } from '@testing-library/react';

// Services
import { MemberService } from '../../../../../services';

// Utils
import { leaveAdminFor } from '../../../../../utils/site-sign-in';

// Hooks
import useSignOut from '.';

vi.mock('../../../../../utils/site-sign-in', async importOriginal => ({
  ...await importOriginal(), leaveAdminFor: vi.fn()
}));

describe('useSignOut', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    leaveAdminFor.mockClear();
  });

  it('ends the session, then leaves for the site', async () => {
    vi.spyOn(MemberService, 'signOut').mockResolvedValue({});
    const { result } = renderHook(() => useSignOut());

    await act(() => result.current.signOut());

    expect(MemberService.signOut).toHaveBeenCalledTimes(1);
    expect(leaveAdminFor).toHaveBeenCalledWith({ address: 'http://localhost:3001' });
    expect(result.current.error).toBe('');
  });

  it('stays with a message when the session could not end, then lets the person try again', async () => {
    vi.spyOn(MemberService, 'signOut').mockRejectedValue(new Error('no answer'));
    const { result } = renderHook(() => useSignOut());

    await act(() => result.current.signOut());

    expect(leaveAdminFor).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ isSigningOut: false, error: 'Could not sign out. Try again.' });
  });

  it('sends one request while the session ends', async () => {
    vi.spyOn(MemberService, 'signOut').mockImplementation(() => new Promise(() => {}));
    const { result } = renderHook(() => useSignOut());

    act(() => {
      result.current.signOut();
    });
    await act(() => result.current.signOut());

    expect(result.current.isSigningOut).toBe(true);
    expect(MemberService.signOut).toHaveBeenCalledTimes(1);
  });
});
