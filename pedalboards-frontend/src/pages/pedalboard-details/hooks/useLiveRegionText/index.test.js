// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useLiveRegionText from '.';

// Constants
import { LIVE_REGION_SETTLE_DELAY_MS } from '../../constants';

const TEXT = 'Loading the plugin';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// Lets the given time pass, inside act since the hook may set its state
const wait = async (durationMs) => {
  await act(async () => {
    vi.advanceTimersByTime(durationMs);
  });
};

it('gives no text while the region is new', () => {
  const { result } = renderHook(() => useLiveRegionText({ text: TEXT }));

  expect(result.current).toBe('');
});

it('still gives no text just before the region settles', async () => {
  const { result } = renderHook(() => useLiveRegionText({ text: TEXT }));

  await wait(LIVE_REGION_SETTLE_DELAY_MS - 1);

  expect(result.current).toBe('');
});

it('gives the text once the region has settled', async () => {
  const { result } = renderHook(() => useLiveRegionText({ text: TEXT }));

  await wait(LIVE_REGION_SETTLE_DELAY_MS);

  expect(result.current).toBe(TEXT);
});

it('follows the text at once after the region has settled', async () => {
  const { result, rerender } = renderHook(props => useLiveRegionText(props), {
    initialProps: { text: '' }
  });
  await wait(LIVE_REGION_SETTLE_DELAY_MS);
  expect(result.current).toBe('');

  rerender({ text: TEXT });
  expect(result.current).toBe(TEXT);

  rerender({ text: '' });
  expect(result.current).toBe('');
});

it('never gives a text that is gone before the region settles', async () => {
  const { result, rerender } = renderHook(props => useLiveRegionText(props), {
    initialProps: { text: TEXT }
  });

  rerender({ text: '' });
  await wait(LIVE_REGION_SETTLE_DELAY_MS);

  expect(result.current).toBe('');
});

it.each([
  ['undefined', undefined],
  ['null', null],
  ['a number', 42],
  ['a boolean', true],
  ['an object', { text: TEXT }],
  ['an array', [TEXT]]
])('gives no text for a text that is %s', async (description, text) => {
  const { result } = renderHook(() => useLiveRegionText({ text }));

  await wait(LIVE_REGION_SETTLE_DELAY_MS);

  expect(result.current).toBe('');
});

it('gives no text when called without parameters', async () => {
  const { result } = renderHook(() => useLiveRegionText());

  await wait(LIVE_REGION_SETTLE_DELAY_MS);

  expect(result.current).toBe('');
});

it('stops waiting once unmounted', () => {
  const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
  const { unmount } = renderHook(() => useLiveRegionText({ text: TEXT }));

  unmount();

  expect(clearTimeoutSpy).toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  clearTimeoutSpy.mockRestore();
});
