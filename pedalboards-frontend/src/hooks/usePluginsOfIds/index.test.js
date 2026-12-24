// Dependencies
import { act, renderHook } from '@testing-library/react';

// Services
import { PedalboardService } from '../../services';

// Hooks
import usePluginsOfIds from '.';

// Utils
import { holdPluginRequests } from '../../test-utils/plugin-requests';

const ABGATE = { _id: 'abgate', label: 'abGate' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion' };
const CATALOGUE = [ABGATE, DISTORTION];

// State without a plugin nor an id to ask for
const IDLE_STATE = {
  plugins: [], isLoading: false, loadingIds: [], hasFailed: false, missingIds: [], retry: expect.any(Function)
};

// Lets the answers of the requests started so far reach the hook
const flushAnswers = () => act(async () => {});

/**
 * Renders the hook for some ids, which the test can change with `rerender({ ids })`.
 *
 * @param {Array<string>} ids - Ids of the plugins.
 */
const renderIds = ids => renderHook(props => usePluginsOfIds(props.ids), { initialProps: { ids } });

/**
 * Checks the whole state of the hook.
 *
 * @param {{ current: Object }} result - Result of `renderHook`.
 * @param {Object} expected - What differs from the state without a plugin nor a request.
 */
const expectState = (result, expected) => expect(result.current).toEqual({ ...IDLE_STATE, ...expected });

afterEach(() => {
  vi.restoreAllMocks();
});

it('loads the plugins of the ids, in the order of the ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE, DISTORTION] });

  const { result } = renderIds(['rkr-distortion', 'abgate']);

  expectState(result, { isLoading: true, loadingIds: ['rkr-distortion', 'abgate'] });

  await flushAnswers();

  expectState(result, { plugins: [DISTORTION, ABGATE] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledWith(['rkr-distortion', 'abgate']);
});

it('lists an id that the API does not know apart, and does not ask for it again', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE] });
  const { result, rerender } = renderIds(['abgate', 'nope']);
  await flushAnswers();

  rerender({ ids: ['nope', 'abgate'] });
  await flushAnswers();

  expectState(result, { plugins: [ABGATE], missingIds: ['nope'] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledTimes(1);
});

it('keeps the other plugins at once when an id is removed, without a request', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue({ data: [ABGATE, DISTORTION] });
  const { result, rerender } = renderIds(['abgate', 'rkr-distortion']);
  await flushAnswers();

  rerender({ ids: ['rkr-distortion'] });

  expectState(result, { plugins: [DISTORTION] });
  expect(PedalboardService.findPluginsByIds).toHaveBeenCalledTimes(1);
});

it('asks only for the ids it has not asked for', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds')
    .mockResolvedValueOnce({ data: [ABGATE] })
    .mockResolvedValueOnce({ data: [DISTORTION] });
  const { result, rerender } = renderIds(['abgate']);
  await flushAnswers();

  rerender({ ids: ['abgate', 'rkr-distortion'] });

  expectState(result, { plugins: [ABGATE], isLoading: true, loadingIds: ['rkr-distortion'] });

  await flushAnswers();

  expect(PedalboardService.findPluginsByIds).toHaveBeenLastCalledWith(['rkr-distortion']);
  expect(result.current.plugins).toEqual([ABGATE, DISTORTION]);
});

it('tells when the request fails', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockRejectedValue(new Error('offline'));

  const { result } = renderIds(['abgate']);
  await flushAnswers();

  expectState(result, { hasFailed: true });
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

  expectState(result, { plugins: [DISTORTION] });
});

it('reads an answer without plugins as unknown ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds').mockResolvedValue(undefined);

  const { result } = renderIds(['abgate']);
  await flushAnswers();

  expectState(result, { missingIds: ['abgate'] });
});

it('makes no request without ids', async () => {
  vi.spyOn(PedalboardService, 'findPluginsByIds');

  const { result } = renderIds([]);
  await flushAnswers();

  expectState(result, {});
  expect(PedalboardService.findPluginsByIds).not.toHaveBeenCalled();
});

describe('a failure', () => {
  it('is forgotten when the failed id leaves, and does not come back with it before the answer', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate']);
    await requests[0].fail();

    rerender({ ids: [] });
    expectState(result, {});

    rerender({ ids: ['abgate'] });
    expectState(result, { isLoading: true, loadingIds: ['abgate'] });
    expect(requests).toHaveLength(2);

    await requests[1].answer();
    expectState(result, { plugins: [ABGATE] });
  });

  it('is forgotten when another id comes, both asked for in one request', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate']);
    await requests[0].fail();

    rerender({ ids: ['abgate', 'rkr-distortion'] });

    expectState(result, { isLoading: true, loadingIds: ['abgate', 'rkr-distortion'] });
    expect(requests.map(({ ids }) => ids)).toEqual([['abgate'], ['abgate', 'rkr-distortion']]);

    await requests[1].fail();
    expectState(result, { hasFailed: true });
  });

  it('is forgotten when one of the failed ids leaves, as the others are asked for again', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate', 'rkr-distortion']);
    await requests[0].fail();

    rerender({ ids: ['rkr-distortion'] });

    expectState(result, { isLoading: true, loadingIds: ['rkr-distortion'] });
    expect(requests).toHaveLength(2);
    expect(requests[1].ids).toEqual(['rkr-distortion']);
  });

  it('does not come back when the ids return to those that failed while others load', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate']);
    await requests[0].fail();
    rerender({ ids: ['abgate', 'rkr-distortion'] });

    rerender({ ids: ['abgate'] });
    expectState(result, { isLoading: true, loadingIds: ['abgate'] });

    // The late failure of the request left behind says nothing of the last one
    await requests[1].fail();
    expectState(result, { isLoading: true, loadingIds: ['abgate'] });

    await requests[2].fail();
    expectState(result, { hasFailed: true });
  });

  it('stays without a request when a loaded id leaves', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate']);
    await requests[0].answer();
    rerender({ ids: ['abgate', 'rkr-distortion'] });
    await requests[1].fail();

    rerender({ ids: ['rkr-distortion'] });

    expectState(result, { hasFailed: true });
    expect(requests).toHaveLength(2);
  });
});

describe('asking again', () => {
  it('sends the ids that failed, and forgets the failure at once', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result, rerender } = renderIds(['abgate']);
    await requests[0].answer();
    rerender({ ids: ['abgate', 'rkr-distortion'] });
    await requests[1].fail();
    expectState(result, { plugins: [ABGATE], hasFailed: true });

    act(() => result.current.retry());

    expectState(result, { plugins: [ABGATE], isLoading: true, loadingIds: ['rkr-distortion'] });
    expect(requests).toHaveLength(3);
    expect(requests[2].ids).toEqual(['rkr-distortion']);

    await requests[2].answer();
    expectState(result, { plugins: [ABGATE, DISTORTION] });
  });

  it('may fail again, then succeed', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result } = renderIds(['abgate']);
    await requests[0].fail();

    act(() => result.current.retry());
    await requests[1].fail();
    expectState(result, { hasFailed: true });

    act(() => result.current.retry());
    await requests[2].answer();
    expectState(result, { plugins: [ABGATE] });
  });

  it('sends one request for two calls in a row', async () => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result } = renderIds(['abgate']);
    await requests[0].fail();

    act(() => {
      result.current.retry();
      result.current.retry();
    });

    expect(requests).toHaveLength(2);
  });

  it.each([
    ['while the ids load', ['abgate'], () => {}, 1],
    ['once they are loaded', ['abgate'], ([request]) => request.answer(), 1],
    ['without ids', [], () => {}, 0]
  ])('does nothing %s', async (_case, ids, settle, requestCount) => {
    const requests = holdPluginRequests(CATALOGUE);
    const { result } = renderIds(ids);
    await settle(requests);

    act(() => result.current.retry());

    expect(result.current.hasFailed).toBe(false);
    expect(requests).toHaveLength(requestCount);
  });
});
