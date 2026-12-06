// Dependencies
import { act, renderHook } from '@testing-library/react';

// Services
import { MemberService } from '../../../../services';

// Utils
import { flushPromises } from '../../../../test-utils';

// Hooks
import useSignedInMember from '.';

const LEA = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', role: 'owner'
};

describe('useSignedInMember', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('checks, then gives the signed-in member', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: LEA });
    const { result } = renderHook(() => useSignedInMember());

    expect(result.current.status).toBe('checking');

    await flushPromises();

    expect(result.current).toMatchObject({ status: 'signed-in', member: LEA });
  });

  it('tells that no one is signed in', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockRejectedValue({ status: 401 });
    const { result } = renderHook(() => useSignedInMember());

    await flushPromises();

    expect(result.current.status).toBe('signed-out');
  });

  it('asks again once the API answers', async () => {
    const getMember = vi.spyOn(MemberService, 'getSignedInMember')
      .mockRejectedValueOnce({ isNetworkError: true, requestLine: { method: 'GET', path: '/api/me' } })
      .mockResolvedValueOnce({ data: LEA });
    const { result } = renderHook(() => useSignedInMember());
    await flushPromises();

    expect(result.current).toMatchObject({ status: 'unreachable', detail: 'GET /api/me failed, no answer' });

    act(() => result.current.retry());

    expect(result.current.status).toBe('checking');

    await flushPromises();

    expect(result.current).toMatchObject({ status: 'signed-in', member: LEA });
    expect(getMember).toHaveBeenCalledTimes(2);
  });

  it('ignores an answer that comes once the admin is gone', async () => {
    vi.spyOn(console, 'error');
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: LEA });
    const { unmount } = renderHook(() => useSignedInMember());

    unmount();
    await flushPromises();

    expect(console.error).not.toHaveBeenCalled();
  });
});
