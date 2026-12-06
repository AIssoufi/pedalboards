// Dependencies
import { act } from 'react';

// Services
import { ReviewService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import useReviewQueue from '.';

const COUNTS = {
  pending: 2, changes_requested: 1, approved: 0, rejected: 0
};
const ITEM = { submission: { id: 'proposal-1', status: 'pending' }, plugin: null, checks: [] };

// Renders the hook in a component and keeps its last result in `result.current`
const renderQueue = (params) => {
  const result = {};
  const Probe = ({ hookParams }) => {
    result.current = useReviewQueue(hookParams);

    return null;
  };
  const view = render(<Probe hookParams={params} />);

  return { result, rerender: nextParams => view.rerender(<Probe hookParams={nextParams} />) };
};

describe('useReviewQueue', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the counts and the pending proposals by default', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue').mockResolvedValue({ data: { counts: COUNTS, submissions: [ITEM] } });
    const { result } = renderQueue();

    expect(result.current).toMatchObject({
      hasLoaded: false, isLoading: true, counts: {}, items: []
    });

    await flushPromises();

    expect(getQueue).toHaveBeenCalledWith('pending');
    expect(result.current).toMatchObject({
      hasLoaded: true, isLoading: false, failure: null, counts: COUNTS, items: [ITEM]
    });
  });

  it('loads another tab when the status changes', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue').mockResolvedValue({ data: { counts: COUNTS, submissions: [ITEM] } });
    const { result, rerender } = renderQueue({ status: 'pending' });
    await flushPromises();

    getQueue.mockResolvedValue({ data: { counts: COUNTS, submissions: [] } });
    rerender({ status: 'approved' });

    expect(result.current).toMatchObject({ hasLoaded: true, isLoading: true });

    await flushPromises();

    expect(getQueue).toHaveBeenLastCalledWith('approved');
    expect(result.current).toMatchObject({ isLoading: false, items: [] });
  });

  it.each([
    ['no data', {}],
    ['values of other types', { data: { counts: 'x', submissions: 'y' } }],
    ['null counts', { data: { counts: null, submissions: null } }],
    ['no answer', undefined]
  ])('reads an answer with %s as an empty queue', async (title, answer) => {
    vi.spyOn(ReviewService, 'getQueue').mockResolvedValue(answer);
    const { result } = renderQueue();
    await flushPromises();

    expect(result.current).toMatchObject({ counts: {}, items: [], failure: null });
  });

  it('tells why the load failed, and loads again on reload', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue')
      .mockRejectedValueOnce(Object.assign(new Error('only the owner can do this'), { status: 403 }))
      .mockResolvedValue({ data: { counts: COUNTS, submissions: [ITEM] } });
    const { result } = renderQueue();
    await flushPromises();

    expect(result.current.failure).toMatchObject({ message: 'only the owner can do this', isUnreachable: false });

    act(() => result.current.reload());
    await flushPromises();

    expect(getQueue).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ failure: null, items: [ITEM] });
  });

  it('ignores the answer of a tab that is no longer shown', async () => {
    let answerPending;
    vi.spyOn(ReviewService, 'getQueue')
      .mockReturnValueOnce(new Promise((resolve) => {
        answerPending = resolve;
      }))
      .mockResolvedValue({ data: { counts: COUNTS, submissions: [] } });
    const { result, rerender } = renderQueue({ status: 'pending' });

    rerender({ status: 'rejected' });
    await flushPromises();
    answerPending({ data: { counts: COUNTS, submissions: [ITEM] } });
    await flushPromises();

    expect(result.current.items).toEqual([]);
  });
});
