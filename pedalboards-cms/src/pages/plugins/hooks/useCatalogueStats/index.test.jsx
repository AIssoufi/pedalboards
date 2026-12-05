// Services
import { PedalboardService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import useCatalogueStats from './index';

const FACETS_ANSWER = {
  data: {
    brands: [{ name: 'CAPS', count: 20 }, { name: 'MDA', count: 9 }],
    categories: [{ name: 'Reverb', count: 4 }]
  }
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderCatalogueStats = params => {
  const result = {};
  const Probe = props => {
    result.current = useCatalogueStats(props);

    return null;
  };
  const view = render(<Probe {...params} />);

  return {
    result,
    rerender: nextParams => view.rerender(<Probe {...nextParams} />),
    unmount: view.unmount
  };
};

describe('useCatalogueStats', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'countPlugins').mockResolvedValue({ data: 50 });
    vi.spyOn(PedalboardService, 'getFacets').mockResolvedValue(FACETS_ANSWER);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('checks the API, then counts the plugins, the brands and the categories', async () => {
    const hook = renderCatalogueStats({});

    expect(hook.result.current).toEqual({
      pluginCount: 0, brandCount: 0, categoryCount: 0, apiStatus: 'checking'
    });

    await flushPromises();

    expect(hook.result.current).toEqual({
      pluginCount: 50, brandCount: 2, categoryCount: 1, apiStatus: 'connected'
    });
  });

  it.each([
    ['the count', 'countPlugins'],
    ['the facets', 'getFacets']
  ])('tells an unreachable API, with counts of 0, when %s fail', async (label, method) => {
    PedalboardService[method].mockRejectedValue(new Error('The request failed (503)'));
    const hook = renderCatalogueStats({});
    await flushPromises();

    expect(hook.result.current).toEqual({
      pluginCount: 0, brandCount: 0, categoryCount: 0, apiStatus: 'unreachable'
    });
  });

  it('counts again on each new version of the catalogue', async () => {
    const hook = renderCatalogueStats({ version: 0 });
    await flushPromises();

    PedalboardService.countPlugins.mockResolvedValue({ data: 49 });
    hook.rerender({ version: 1 });
    await flushPromises();

    expect(PedalboardService.countPlugins).toHaveBeenCalledTimes(2);
    expect(hook.result.current.pluginCount).toBe(49);
  });

  it('ignores the answer of an older version', async () => {
    let answerFirstCount;
    PedalboardService.countPlugins.mockImplementationOnce(() => new Promise(resolve => {
      answerFirstCount = resolve;
    })).mockResolvedValue({ data: 49 });
    const hook = renderCatalogueStats({ version: 0 });

    hook.rerender({ version: 1 });
    await flushPromises();
    answerFirstCount({ data: 50 });
    await flushPromises();

    expect(hook.result.current.pluginCount).toBe(49);
  });

  it('ignores an answer that comes once the page is left', async () => {
    const hook = renderCatalogueStats({});

    hook.unmount();
    await flushPromises();

    expect(hook.result.current.apiStatus).toBe('checking');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('counts the catalogue without params', async () => {
    const result = {};
    const Probe = () => {
      result.current = useCatalogueStats();

      return null;
    };
    render(<Probe />);
    await flushPromises();

    expect(result.current.pluginCount).toBe(50);
  });
});
