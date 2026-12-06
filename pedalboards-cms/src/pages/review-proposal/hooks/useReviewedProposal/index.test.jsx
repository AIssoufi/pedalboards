// Dependencies
import { act } from 'react';

// Services
import { ReviewService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import useReviewedProposal from '.';

const DATA = {
  submission: { id: 'proposal-1', status: 'pending' }, plugin: null, checks: [], nextId: null
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderProposal = (params) => {
  const result = {};
  const Probe = ({ hookParams }) => {
    result.current = useReviewedProposal(hookParams);

    return null;
  };
  const view = render(<Probe hookParams={params} />);

  return { result, rerender: nextParams => view.rerender(<Probe hookParams={nextParams} />) };
};

describe('useReviewedProposal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the proposal', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({ data: DATA });
    const { result } = renderProposal({ id: 'proposal-1' });

    expect(result.current).toMatchObject({ data: null, hasLoaded: false, isLoading: true });

    await flushPromises();

    expect(getProposal).toHaveBeenCalledWith('proposal-1');
    expect(result.current).toMatchObject({
      data: DATA, hasLoaded: true, isLoading: false, failure: null
    });
  });

  it('loads another proposal when the id changes, without showing the former one', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({ data: DATA });
    const { result, rerender } = renderProposal({ id: 'proposal-1' });
    await flushPromises();

    const next = { ...DATA, submission: { id: 'proposal-2', status: 'pending' } };
    getProposal.mockResolvedValue({ data: next });
    rerender({ id: 'proposal-2' });

    expect(result.current).toMatchObject({ data: null, isLoading: true });

    await flushPromises();

    expect(result.current.data).toEqual(next);
  });

  it.each([
    ['no data', {}],
    ['no proposal', { data: { submission: null } }],
    ['no answer', undefined]
  ])('reads an answer with %s as no proposal', async (title, answer) => {
    vi.spyOn(ReviewService, 'getProposal').mockResolvedValue(answer);
    const { result } = renderProposal({ id: 'proposal-1' });
    await flushPromises();

    expect(result.current).toMatchObject({ data: null, failure: null, isLoading: false });
  });

  it('tells why the proposal could not load, and loads it again on reload', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal')
      .mockRejectedValueOnce(Object.assign(new Error('proposal not found'), { status: 404 }))
      .mockResolvedValue({ data: DATA });
    const { result } = renderProposal({ id: 'proposal-1' });
    await flushPromises();

    expect(result.current).toMatchObject({ data: null, failure: { message: 'proposal not found', isUnreachable: false } });

    act(() => result.current.reload());
    await flushPromises();

    expect(getProposal).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ data: DATA, failure: null });
  });

  it('tells that an unusable id has no proposal', async () => {
    const { result } = renderProposal({ id: '..' });
    await flushPromises();

    expect(result.current.failure).toMatchObject({ message: 'The proposal has no id' });
  });
});
