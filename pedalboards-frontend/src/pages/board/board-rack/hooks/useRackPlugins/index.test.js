// Dependencies
import { act, renderHook } from '@testing-library/react';

// Services
import { PedalboardService } from '../../../../../services';

// Constants
import { RACK_PAGE_SIZE } from '../../../constants';

// Hooks
import useRackPlugins from '.';

const ABGATE = { _id: 'abgate', label: 'abGate' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion' };

// Lets the answer of the request reach the hook
const flushAnswers = () => act(async () => {});

afterEach(() => {
  vi.restoreAllMocks();
});

it('loads the catalogue once, in one page', async () => {
  vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: [ABGATE, DISTORTION] });

  const { result, rerender } = renderHook(() => useRackPlugins());

  expect(result.current).toMatchObject({ plugins: [], isLoading: true, hasFailed: false });

  await flushAnswers();
  rerender();

  expect(result.current).toMatchObject({ plugins: [ABGATE, DISTORTION], isLoading: false, hasFailed: false });
  expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(1);
  expect(PedalboardService.findPlugins).toHaveBeenCalledWith({ pageSize: RACK_PAGE_SIZE });
});

it('drops the plugins without a valid id', async () => {
  vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({
    data: [ABGATE, null, { label: 'No id' }, { _id: '   ' }, 'abgate']
  });

  const { result } = renderHook(() => useRackPlugins());
  await flushAnswers();

  expect(result.current.plugins).toEqual([ABGATE]);
});

it.each([
  ['no data', {}],
  ['data that is not a list', { data: 'abgate' }],
  ['no answer', undefined]
])('shows an empty rack for an answer with %s', async (description, answer) => {
  vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue(answer);

  const { result } = renderHook(() => useRackPlugins());
  await flushAnswers();

  expect(result.current).toMatchObject({ plugins: [], isLoading: false, hasFailed: false });
});

it('reports a failed request', async () => {
  vi.spyOn(PedalboardService, 'findPlugins').mockRejectedValue(new Error('Network'));

  const { result } = renderHook(() => useRackPlugins());
  await flushAnswers();

  expect(result.current).toMatchObject({ plugins: [], isLoading: false, hasFailed: true });
});

it('sends a failed request again', async () => {
  vi.spyOn(PedalboardService, 'findPlugins').mockRejectedValueOnce(new Error('Network'))
    .mockResolvedValue({ data: [ABGATE] });
  const { result } = renderHook(() => useRackPlugins());
  await flushAnswers();

  act(() => result.current.retry());
  expect(result.current).toMatchObject({ plugins: [], isLoading: true, hasFailed: false });
  await flushAnswers();

  expect(result.current).toMatchObject({ plugins: [ABGATE], isLoading: false, hasFailed: false });
  expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(2);
  expect(PedalboardService.findPlugins).toHaveBeenLastCalledWith({ pageSize: RACK_PAGE_SIZE });
});

it('sends nothing again while the rack loads, nor once it has loaded', async () => {
  vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: [ABGATE] });
  const { result } = renderHook(() => useRackPlugins());

  act(() => result.current.retry());
  await flushAnswers();
  act(() => result.current.retry());
  await flushAnswers();

  expect(result.current).toMatchObject({ plugins: [ABGATE], isLoading: false, hasFailed: false });
  expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(1);
});

it('ignores an answer that comes after the rack is gone', async () => {
  let answer;
  vi.spyOn(PedalboardService, 'findPlugins').mockReturnValue(new Promise((resolve) => {
    answer = resolve;
  }));
  const consoleError = vi.spyOn(console, 'error');

  const { result, unmount } = renderHook(() => useRackPlugins());
  unmount();
  await act(async () => answer({ data: [ABGATE] }));

  expect(result.current.isLoading).toBe(true);
  expect(consoleError).not.toHaveBeenCalled();
});
