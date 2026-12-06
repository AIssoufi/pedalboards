// Dependencies
import { act } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import useHiddenBoards from '.';

const RIG = {
  slug: 'k7mq2x9pa4re', name: 'Funky wah rig', reason: 'Spam.', hiddenAt: '2026-12-05T10:00:00.000Z'
};
const CRUNCH = { ...RIG, slug: 'crunch234567', name: 'Crunch' };

// Renders the hook in a component and keeps its last result in `result.current`
const renderHiddenBoards = () => {
  const result = {};
  const Probe = () => {
    result.current = useHiddenBoards();

    return null;
  };
  const view = render(<Probe />);

  return { result, unmount: view.unmount };
};

/**
 * Makes the page hidden or visible, as a change of tab does, and tells it.
 *
 * @param {string} state - `hidden` or `visible`.
 */
const changeVisibility = (state) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

describe('useHiddenBoards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the hidden boards', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 2 } });
    const { result } = renderHiddenBoards();

    expect(result.current).toMatchObject({ hasLoaded: false, isLoading: true, boards: [] });

    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({
      hasLoaded: true, isLoading: false, failure: null, boards: [CRUNCH, RIG], total: 2
    });
  });

  it.each([
    ['no data', {}],
    ['values of other types', { data: { boards: 'x', total: '2' } }],
    ['no answer', undefined]
  ])('reads an answer with %s as no board', async (title, answer) => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue(answer);
    const { result } = renderHiddenBoards();
    await flushPromises();

    expect(result.current).toMatchObject({ boards: [], total: null, failure: null, hasLoaded: true });
  });

  it('loads the list again when the owner comes back to the page, not when they leave it', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 2 } });
    const { result } = renderHiddenBoards();
    await flushPromises();

    changeVisibility('hidden');
    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(1);

    listHiddenBoards.mockResolvedValue({ data: { boards: [RIG], total: 1 } });
    changeVisibility('visible');

    expect(result.current.isLoading).toBe(true);

    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ isLoading: false, boards: [RIG], total: 1 });
  });

  it('ignores the answer of a former load that comes late', async () => {
    let answerFirst;
    vi.spyOn(CommunityService, 'listHiddenBoards')
      .mockReturnValueOnce(new Promise((resolve) => {
        answerFirst = resolve;
      }))
      .mockResolvedValue({ data: { boards: [RIG], total: 1 } });
    const { result } = renderHiddenBoards();

    act(() => result.current.reload());
    await flushPromises();
    answerFirst({ data: { boards: [CRUNCH, RIG], total: 2 } });
    await flushPromises();

    expect(result.current.boards).toEqual([RIG]);
  });

  it('stops listening once the page is left', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [], total: 0 } });
    const { unmount } = renderHiddenBoards();
    await flushPromises();
    unmount();

    changeVisibility('visible');
    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(1);
  });

  it('tells why the boards could not load, and loads them again on reload', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards')
      .mockRejectedValueOnce(Object.assign(new Error('only the owner can do this'), { status: 403 }))
      .mockResolvedValue({ data: { boards: [RIG], total: 1 } });
    const { result } = renderHiddenBoards();
    await flushPromises();

    expect(result.current.failure).toMatchObject({ message: 'only the owner can do this', isUnreachable: false });

    act(() => result.current.reload());
    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ failure: null, boards: [RIG] });
  });
});
