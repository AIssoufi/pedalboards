// Dependencies
import { act, renderHook, waitFor } from '@testing-library/react';

// Hooks
import useAccountData from '.';

// Services
import { AccountService, MemberService } from '../../../../services';

// Constants
import { LOAD_STATUSES } from '../../constants';

const PROFILE = {
  id: 'u1', email: 'lea@example.com', name: 'Léa', image: null, role: 'member'
};
const GITHUB = {
  id: 'link-1', providerId: 'github', accountId: '4242', createdAt: '2026-12-01T10:00:00.000Z'
};

/**
 * Renders the hook once its data is read.
 *
 * @returns The result of the hook.
 */
const renderReady = async () => {
  vi.spyOn(MemberService, 'getProfile').mockResolvedValue(PROFILE);
  vi.spyOn(AccountService, 'listSignInMethods').mockResolvedValue([GITHUB]);
  const rendered = renderHook(() => useAccountData({ isEnabled: true }));
  await waitFor(() => expect(rendered.result.current.status).toBe(LOAD_STATUSES.READY));
  return rendered;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAccountData', () => {
  it('reads the profile and the sign-in methods', async () => {
    const { result } = await renderReady();

    expect(result.current.profile).toEqual(PROFILE);
    expect(result.current.methods).toEqual([GITHUB]);
  });

  it('reads nothing until it is enabled', () => {
    const getProfile = vi.spyOn(MemberService, 'getProfile');
    const { result } = renderHook(() => useAccountData({ isEnabled: false }));

    expect(result.current.status).toBe(LOAD_STATUSES.LOADING);
    expect(getProfile).not.toHaveBeenCalled();
  });

  it.each([
    ['the profile fails', () => vi.spyOn(MemberService, 'getProfile').mockRejectedValue(new Error('offline'))],
    ['the methods fail', () => vi.spyOn(AccountService, 'listSignInMethods').mockRejectedValue(new Error('offline'))],
    ['the profile has no address', () => vi.spyOn(MemberService, 'getProfile').mockResolvedValue({ name: 'Léa' })]
  ])('fails when %s', async (description, fail) => {
    vi.spyOn(MemberService, 'getProfile').mockResolvedValue(PROFILE);
    vi.spyOn(AccountService, 'listSignInMethods').mockResolvedValue([]);
    fail();

    const { result } = renderHook(() => useAccountData({ isEnabled: true }));

    await waitFor(() => expect(result.current.status).toBe(LOAD_STATUSES.FAILED));
  });

  it('reads an answer without a list as no method', async () => {
    vi.spyOn(MemberService, 'getProfile').mockResolvedValue(PROFILE);
    vi.spyOn(AccountService, 'listSignInMethods').mockResolvedValue(null);

    const { result } = renderHook(() => useAccountData({ isEnabled: true }));

    await waitFor(() => expect(result.current.status).toBe(LOAD_STATUSES.READY));
    expect(result.current.methods).toEqual([]);
  });

  it('reads again after a failure', async () => {
    vi.spyOn(MemberService, 'getProfile').mockRejectedValueOnce(new Error('offline')).mockResolvedValue(PROFILE);
    vi.spyOn(AccountService, 'listSignInMethods').mockResolvedValue([]);
    const { result } = renderHook(() => useAccountData({ isEnabled: true }));
    await waitFor(() => expect(result.current.status).toBe(LOAD_STATUSES.FAILED));

    act(() => result.current.reload());

    expect(result.current.status).toBe(LOAD_STATUSES.LOADING);
    await waitFor(() => expect(result.current.status).toBe(LOAD_STATUSES.READY));
  });

  it('shows the profile and the methods that the actions give back, and ignores the others', async () => {
    const { result } = await renderReady();

    act(() => {
      result.current.replaceProfile({ ...PROFILE, name: 'Léa M.' });
      result.current.replaceMethods([]);
    });
    act(() => {
      result.current.replaceProfile(undefined);
      result.current.replaceMethods(null);
    });

    expect(result.current.profile.name).toBe('Léa M.');
    expect(result.current.methods).toEqual([]);
  });
});
