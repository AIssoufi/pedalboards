// Dependencies
import { renderHook, waitFor } from '@testing-library/react';

// Hooks
import useRelatedPlugins from '.';

// Test utils
import { jsonResponse } from '../../../../test-utils/fetch';

const FILTERS = [
  { _id: 'c-autofilter', label: 'AutoFilter' },
  { _id: 'gxbooster', label: 'GxBooster' },
  { _id: 'highpassfilter', label: 'HighPassFilter' },
  { _id: 'tap-equalizer-bw', label: 'Equalizer/B' },
  { _id: 'auto-wah', label: 'Wah' }
];

const fetchedUrl = () => new URL(String(window.fetch.mock.calls[0][0]));

afterEach(() => {
  vi.restoreAllMocks();
});

it('fetches the others of the category, up to four', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { data: FILTERS } }));
  const { result } = renderHook(() => useRelatedPlugins({ pluginId: 'c-autofilter', category: 'Filter' }));

  await waitFor(() => expect(result.current).toHaveLength(4));
  expect(result.current.map(plugin => plugin._id)).toEqual(['gxbooster', 'highpassfilter', 'tap-equalizer-bw', 'auto-wah']);
  expect(fetchedUrl().searchParams.get('category')).toBe('Filter');
  expect(fetchedUrl().searchParams.get('pagesize')).toBe('5');
});

it('gives none while the plugins load', () => {
  vi.spyOn(window, 'fetch').mockReturnValue(new Promise(() => {}));
  const { result } = renderHook(() => useRelatedPlugins({ pluginId: 'c-autofilter', category: 'Filter' }));

  expect(result.current).toEqual([]);
});

it('gives none when the request fails', async () => {
  vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: 500 }));
  const { result } = renderHook(() => useRelatedPlugins({ pluginId: 'c-autofilter', category: 'Filter' }));

  await waitFor(() => expect(window.fetch).toHaveBeenCalledTimes(1));
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  expect(result.current).toEqual([]);
});

it.each([
  ['no plugin id', { category: 'Filter' }],
  ['a blank category', { pluginId: 'c-autofilter', category: '  ' }],
  ['no category', { pluginId: 'c-autofilter' }]
])('fetches nothing with %s', (description, params) => {
  vi.spyOn(window, 'fetch');
  const { result } = renderHook(() => useRelatedPlugins(params));

  expect(window.fetch).not.toHaveBeenCalled();
  expect(result.current).toEqual([]);
});

it('ignores the late answer of a previous plugin', async () => {
  const answers = [];
  vi.spyOn(window, 'fetch').mockImplementation(() => new Promise((resolve) => { answers.push(resolve); }));
  const { result, rerender } = renderHook(params => useRelatedPlugins(params), {
    initialProps: { pluginId: 'c-autofilter', category: 'Filter' }
  });

  rerender({ pluginId: 'mda-ambience', category: 'Reverb' });
  answers[1](jsonResponse({ body: { data: [{ _id: 'c-plate', label: 'Plate' }] } }));
  await waitFor(() => expect(result.current.map(plugin => plugin._id)).toEqual(['c-plate']));
  answers[0](jsonResponse({ body: { data: FILTERS } }));
  await new Promise((resolve) => { setTimeout(resolve, 0); });

  expect(result.current.map(plugin => plugin._id)).toEqual(['c-plate']);
});

it('keeps the same empty list between renders', () => {
  const { result, rerender } = renderHook(() => useRelatedPlugins({}));
  const first = result.current;

  rerender();

  expect(result.current).toBe(first);
});
