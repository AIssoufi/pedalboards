// Dependencies
import { act, renderHook, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Hooks
import usePendingCount from '.';

/**
 * Answers the counts of the review queue.
 *
 * @param {Object} [counts] - The counts.
 */
const answerCounts = (counts = { pending: 3, changes_requested: 0, approved: 1, rejected: 0 }) => {
  globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ data: counts }) });
};

/**
 * Renders the hook inside a router, and gives a function that moves it to another page.
 *
 * @param {Object} params - Parameters of the hook.
 * @returns {Object} The rendered hook, and `goTo`.
 */
const renderAt = (params) => {
  let router;
  const wrapper = ({ children }) => {
    router = router ?? createMemoryRouter([{ path: '*', element: children }], { initialEntries: ['/review'] });
    return <RouterProvider router={router} />;
  };
  const view = renderHook(() => usePendingCount(params), { wrapper });

  return { ...view, goTo: path => act(() => router.navigate(path)) };
};

describe('usePendingCount', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads the count of the pending proposals for the owner', async () => {
    answerCounts();

    const { result } = renderAt({ isEnabled: true });

    await waitFor(() => expect(result.current).toBe(3));
    expect(String(globalThis.fetch.mock.calls[0][0])).toBe('http://localhost:8080/api/admin/submissions/counts');
  });

  it('loads it again on another page', async () => {
    answerCounts();
    const { result, goTo } = renderAt({ isEnabled: true });
    await waitFor(() => expect(result.current).toBe(3));

    answerCounts({ pending: 2 });
    await goTo('/plugins');

    await waitFor(() => expect(result.current).toBe(2));
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('loads it again after a decision, on the same page', async () => {
    answerCounts();
    const { result } = renderAt({ isEnabled: true });
    await waitFor(() => expect(result.current).toBe(3));

    answerCounts({ pending: 2 });
    act(() => {
      window.dispatchEvent(new Event('pedalboards:review-decided'));
    });

    await waitFor(() => expect(result.current).toBe(2));
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('asks nothing when it is not enabled, even after a decision', () => {
    const { result } = renderAt({ isEnabled: false });
    act(() => {
      window.dispatchEvent(new Event('pedalboards:review-decided'));
    });

    expect(result.current).toBe(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('stays at 0 when the API gives no answer', async () => {
    globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const { result } = renderAt({ isEnabled: true });

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    expect(result.current).toBe(0);
  });

  it('asks nothing without parameters', () => {
    const { result } = renderAt();

    expect(result.current).toBe(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
