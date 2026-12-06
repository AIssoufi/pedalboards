// Dependencies
import { act } from 'react';

// Services
import { SubmissionService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Hooks
import useMyPlugins from '.';

const BITCRUSHER = { _id: 'lm-bitcrusher', name: 'LM Bitcrusher', liveSince: null };
const PROPOSAL = { id: 'proposal-1', kind: 'new', pluginId: 'lm-octaver', status: 'pending', fields: {} };

// Renders the hook in a component and keeps its last result in `result.current`
const renderMyPlugins = () => {
  const result = {};
  const Probe = () => {
    result.current = useMyPlugins();

    return null;
  };
  const view = render(<Probe />);

  return { result, unmount: view.unmount };
};

describe('useMyPlugins', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the plugins and the proposals of the member', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({ data: { plugins: [BITCRUSHER], submissions: [PROPOSAL] } });
    const { result } = renderMyPlugins();

    expect(result.current).toMatchObject({ hasLoaded: false, isLoading: true, plugins: [], submissions: [] });

    await flushPromises();

    expect(result.current).toMatchObject({
      hasLoaded: true, isLoading: false, failure: null, plugins: [BITCRUSHER], submissions: [PROPOSAL]
    });
  });

  it.each([
    ['no data', {}],
    ['lists of other values', { data: { plugins: 'x', submissions: [null, 7, PROPOSAL] } }],
    ['no answer', undefined]
  ])('keeps the objects of an answer with %s', async (title, answer) => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue(answer);
    const { result } = renderMyPlugins();
    await flushPromises();

    expect(result.current.plugins).toEqual([]);
    expect(result.current.submissions).toEqual(answer?.data?.submissions ? [PROPOSAL] : []);
  });

  it('tells why the load failed, and loads again on reload', async () => {
    const getMyPlugins = vi.spyOn(SubmissionService, 'getMyPlugins')
      .mockRejectedValueOnce(Object.assign(new Error('database connection error'), { status: 503 }))
      .mockResolvedValueOnce({ data: { plugins: [BITCRUSHER], submissions: [] } });
    const { result } = renderMyPlugins();
    await flushPromises();

    expect(result.current.failure).toMatchObject({ message: 'database connection error' });
    expect(result.current.isLoading).toBe(false);

    act(() => result.current.reload());

    expect(result.current.isLoading).toBe(true);

    await flushPromises();

    expect(getMyPlugins).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ failure: null, plugins: [BITCRUSHER] });
  });

  it('ignores an answer that comes once the page is left', async () => {
    let answer;
    vi.spyOn(SubmissionService, 'getMyPlugins').mockImplementation(() => new Promise(resolve => {
      answer = resolve;
    }));
    const { result, unmount } = renderMyPlugins();

    unmount();
    answer({ data: { plugins: [BITCRUSHER], submissions: [] } });
    await flushPromises();

    expect(result.current.plugins).toEqual([]);
  });
});
