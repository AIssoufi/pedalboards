// Dependencies
import { act, renderHook } from '@testing-library/react';

// Services
import { PedalboardService } from '../../services';

// Hooks
import usePluginsOfIds from '.';

const ABGATE = { _id: 'abgate', label: 'abGate' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion' };

// Lets the answers of the requests started so far reach the hook
const flushAnswers = () => act(async () => {});

/**
 * Renders the hook for some ids, which the test can change with `rerender({ ids })`.
 *
 * @param {Array<string>} ids - Ids of the plugins.
 */
const renderIds = ids => renderHook(props => usePluginsOfIds(props.ids), { initialProps: { ids } });

afterEach(() => {
  vi.restoreAllMocks();
});

it('loads the plugins of the ids, in the order of the ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE, DISTORTION] });

  const { result } = renderIds(['rkr-distortion', 'abgate']);

  expect(result.current).toEqual({ plugins: [], isLoading: true, hasFailed: false, missingIds: [] });

  await flushAnswers();

  expect(result.current).toEqual({ plugins: [DISTORTION, ABGATE], isLoading: false, hasFailed: false, missingIds: [] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledWith(['rkr-distortion', 'abgate']);
});

it('lists an id that the API does not know apart, and does not ask for it again', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE] });
  const { result, rerender } = renderIds(['abgate', 'nope']);
  await flushAnswers();

  rerender({ ids: ['nope', 'abgate'] });
  await flushAnswers();

  expect(result.current).toEqual({ plugins: [ABGATE], isLoading: false, hasFailed: false, missingIds: ['nope'] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledTimes(1);
});

it('keeps the other plugins at once when an id is removed, without a request', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE, DISTORTION] });
  const { result, rerender } = renderIds(['abgate', 'rkr-distortion']);
  await flushAnswers();

  rerender({ ids: ['rkr-distortion'] });

  expect(result.current).toEqual({ plugins: [DISTORTION], isLoading: false, hasFailed: false, missingIds: [] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledTimes(1);
});

it('asks only for the ids it has not asked for', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds')
    .mockResolvedValueOnce({ data: [ABGATE] })
    .mockResolvedValueOnce({ data: [DISTORTION] });
  const { result, rerender } = renderIds(['abgate']);
  await flushAnswers();

  rerender({ ids: ['abgate', 'rkr-distortion'] });

  expect(result.current).toEqual({ plugins: [ABGATE], isLoading: true, hasFailed: false, missingIds: [] });

  await flushAnswers();

  expect(PedalboardService.findPluginsByIds).toHaveBeenLastCalledWith(['rkr-distortion']);
  expect(result.current.plugins).toEqual([ABGATE, DISTORTION]);
});

it('tells when the request fails', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockRejectedValue(new Error('offline'));

  const { result } = renderIds(['abgate']);
  await flushAnswers();

  expect(result.current).toEqual({ plugins: [], isLoading: false, hasFailed: true, missingIds: [] });
});

it('ignores the late answer for ids that changed meanwhile', async () => {
  let answerFirst;
  vi.spyOn(PedalboardService, 'findPluginsByIds')
    .mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; }))
    .mockResolvedValueOnce({ data: [DISTORTION] });
  const { result, rerender } = renderIds(['abgate']);

  rerender({ ids: ['rkr-distortion'] });
  await flushAnswers();
  await act(async () => answerFirst({ data: [ABGATE] }));

  expect(result.current).toEqual({ plugins: [DISTORTION], isLoading: false, hasFailed: false, missingIds: [] });
});

it('reads an answer without plugins as unknown ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue(undefined);

  const { result } = renderIds(['abgate']);
  await flushAnswers();

  expect(result.current).toEqual({ plugins: [], isLoading: false, hasFailed: false, missingIds: ['abgate'] });
});

it('makes no request without ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds');

  const { result } = renderIds([]);
  await flushAnswers();

  expect(result.current).toEqual({ plugins: [], isLoading: false, hasFailed: false, missingIds: [] });
  expect(PedalboardService.findPluginsByIds).not.toHaveBeenCalled();
});
