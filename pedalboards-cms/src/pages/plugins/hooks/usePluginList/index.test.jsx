// Dependencies
import { act } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import usePluginList from './index';

const GATE = { _id: 'gate', name: 'Gate' };

const REVERB = { _id: 'reverb', name: 'Reverb' };

const getPluginsOnThreePages = ({ page }) => Promise.resolve({
  data: [GATE], count: 25, currentPage: page, numberPages: 3
});

const findPluginsOnOnePage = () => Promise.resolve({
  data: [REVERB], count: 1, currentPage: 1, numberPages: 1
});

// A promise and the functions that settle it, for an answer that the test sends when it chooses
const deferAnswer = () => {
  const deferred = {};
  deferred.promise = new Promise((resolve, reject) => {
    deferred.resolve = resolve;
    deferred.reject = reject;
  });

  return deferred;
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderPluginList = params => {
  const result = {};
  const Probe = props => {
    result.current = usePluginList(props);

    return null;
  };
  const view = render(<Probe {...params} />);

  return {
    result,
    rerender: nextParams => view.rerender(<Probe {...nextParams} />),
    unmount: view.unmount
  };
};

describe('usePluginList', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'getPlugins').mockImplementation(getPluginsOnThreePages);
    vi.spyOn(PedalboardService, 'findPlugins').mockImplementation(findPluginsOnOnePage);
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the first page of every plugin without a search', async () => {
    const hook = renderPluginList({});

    expect(hook.result.current).toMatchObject({
      plugins: [], isLoading: true, hasLoaded: false, errorMessage: ''
    });

    await flushPromises();

    expect(PedalboardService.getPlugins).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 10 });
    expect(hook.result.current).toMatchObject({
      plugins: [GATE],
      count: 25,
      pageCount: 3,
      currentPage: 1,
      isLoading: false,
      hasLoaded: true,
      errorMessage: '',
      version: 0
    });
  });

  it('searches the text in the title, the name, the brand and the id of the plugins', async () => {
    const hook = renderPluginList({ query: 'gate' });
    await flushPromises();

    const [[{ searchParams, page, pageSize }]] = PedalboardService.findPlugins.mock.calls;

    expect(searchParams.toString()).toBe('label=gate&name=gate&brand=gate&id=gate');
    expect({ page, pageSize }).toEqual({ page: 1, pageSize: 10 });
    expect(PedalboardService.getPlugins).not.toHaveBeenCalled();
    expect(hook.result.current.plugins).toEqual([REVERB]);
  });

  it('loads the page asked for, and loads again when it changes', async () => {
    const hook = renderPluginList({ page: 2 });
    await flushPromises();

    hook.rerender({ page: 3 });

    expect(hook.result.current.isLoading).toBe(true);

    await flushPromises();

    expect(PedalboardService.getPlugins.mock.calls.map(([params]) => params.page)).toEqual([2, 3]);
    expect(hook.result.current).toMatchObject({ currentPage: 3, isLoading: false });
  });

  it('keeps the rows of the last answer while the next one loads', async () => {
    const hook = renderPluginList({});
    await flushPromises();

    hook.rerender({ query: 'rev' });

    expect(hook.result.current).toMatchObject({ plugins: [GATE], isLoading: true });

    // Lets the search answer within the test
    await flushPromises();
  });

  it('ignores the answer of an older search', async () => {
    const olderAnswer = deferAnswer();
    PedalboardService.findPlugins
      .mockImplementationOnce(() => olderAnswer.promise)
      .mockImplementationOnce(findPluginsOnOnePage);
    const hook = renderPluginList({ query: 'g' });

    hook.rerender({ query: 'rev' });
    await flushPromises();
    olderAnswer.resolve({ data: [GATE], count: 1, numberPages: 1 });
    await flushPromises();

    expect(hook.result.current.plugins).toEqual([REVERB]);
  });

  it('ignores an answer that comes once the page is left', async () => {
    const answer = deferAnswer();
    PedalboardService.getPlugins.mockImplementationOnce(() => answer.promise);
    const hook = renderPluginList({});

    hook.unmount();
    answer.resolve({ data: [GATE], numberPages: 1 });
    await flushPromises();

    expect(hook.result.current.plugins).toEqual([]);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('gives the last page for a page past it, and keeps the last rows', async () => {
    const onPastLastPage = vi.fn();
    const hook = renderPluginList({ page: 1, onPastLastPage });
    await flushPromises();

    hook.rerender({ page: 7, onPastLastPage });
    await flushPromises();

    expect(onPastLastPage).toHaveBeenCalledExactlyOnceWith(3);
    expect(hook.result.current.plugins).toEqual([GATE]);
  });

  it.each([undefined, 'last'])('ignores a page past the last for %p', async callback => {
    renderPluginList({ page: 7, onPastLastPage: callback });

    await expect(flushPromises()).resolves.toBeUndefined();
  });

  it('shows the message of a failed request, and clears it after a success', async () => {
    PedalboardService.getPlugins.mockRejectedValueOnce(new Error('The request failed (500)'));
    const hook = renderPluginList({});
    await flushPromises();

    expect(hook.result.current).toMatchObject({
      errorMessage: 'The request failed (500)', isLoading: false, hasLoaded: true
    });

    hook.rerender({ page: 2 });
    await flushPromises();

    expect(hook.result.current.errorMessage).toBe('');
  });

  it('deletes a plugin, then loads the page again on a new version', async () => {
    const hook = renderPluginList({ page: 2 });
    await flushPromises();

    act(() => hook.result.current.deletePlugin('gate'));
    await flushPromises();

    expect(PedalboardService.deletePlugin)
      .toHaveBeenCalledExactlyOnceWith({ id: 'gate', page: 2, pageSize: 10 });
    expect(PedalboardService.getPlugins).toHaveBeenCalledTimes(2);
    expect(hook.result.current.version).toBe(1);
  });

  it('shows the message of a failed delete, and keeps the page', async () => {
    PedalboardService.deletePlugin.mockRejectedValue(new Error('plugin not found'));
    const hook = renderPluginList({});
    await flushPromises();

    act(() => hook.result.current.deletePlugin('gate'));
    await flushPromises();

    expect(hook.result.current).toMatchObject({
      plugins: [GATE], errorMessage: 'plugin not found', version: 0
    });
    expect(PedalboardService.getPlugins).toHaveBeenCalledOnce();
  });

  it.each([
    ['null', null],
    ['a text', 'plugins'],
    ['an answer without a list', { data: { _id: 'gate' } }]
  ])('shows no plugin for an answer that is %s', async (label, answer) => {
    PedalboardService.getPlugins.mockResolvedValueOnce(answer);
    const hook = renderPluginList({});
    await flushPromises();

    expect(hook.result.current).toMatchObject({ plugins: [], count: 0, pageCount: 0 });
  });
});
