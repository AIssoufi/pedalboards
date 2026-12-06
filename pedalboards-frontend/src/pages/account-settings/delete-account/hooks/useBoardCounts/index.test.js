// Dependencies
import { renderHook, waitFor } from '@testing-library/react';

// Hooks
import useBoardCounts from '.';

// Services
import { MemberService } from '../../../../../services';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBoardCounts', () => {
  it('counts the pedalboards once enabled', async () => {
    vi.spyOn(MemberService, 'listBoards').mockResolvedValue([{ isPublic: true }, { isPublic: false }]);

    const { result } = renderHook(() => useBoardCounts({ isEnabled: true }));

    await waitFor(() => expect(result.current).toEqual({ total: 2, publicCount: 1 }));
  });

  it('counts nothing until enabled', () => {
    const listBoards = vi.spyOn(MemberService, 'listBoards');

    const { result } = renderHook(() => useBoardCounts({ isEnabled: false }));

    expect(result.current).toBeNull();
    expect(listBoards).not.toHaveBeenCalled();
  });

  it('leaves the counts unknown when the list fails', async () => {
    const listBoards = vi.spyOn(MemberService, 'listBoards').mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useBoardCounts({ isEnabled: true }));

    await waitFor(() => expect(listBoards).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });

  it('ignores an answer that comes once disabled', async () => {
    let resolve;
    vi.spyOn(MemberService, 'listBoards').mockImplementation(() => new Promise((done) => { resolve = done; }));
    const { result, rerender } = renderHook(({ isEnabled }) => useBoardCounts({ isEnabled }), { initialProps: { isEnabled: true } });

    rerender({ isEnabled: false });
    resolve([{ isPublic: true }]);
    await Promise.resolve();

    expect(result.current).toBeNull();
  });
});
