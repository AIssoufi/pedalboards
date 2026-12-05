// Dependencies
import { act } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import usePluginDelete from './index';

const GATE = { _id: 'abgate', name: 'abGate' };

// Renders the hook in a component and keeps its last result in `result.current`
const renderPluginDelete = params => {
  const result = {};
  const Probe = props => {
    result.current = usePluginDelete(props);

    return null;
  };
  render(<Probe {...params} />);

  return result;
};

describe('usePluginDelete', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue({ msg: 'plugin deleted' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deletes the plugin, then gives it to its callback', async () => {
    const onDeleted = vi.fn();
    const result = renderPluginDelete({ plugin: GATE, onDeleted });

    act(() => result.current.deletePlugin());

    expect(result.current.isDeleting).toBe(true);

    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'abgate' });
    expect(onDeleted).toHaveBeenCalledExactlyOnceWith(GATE);
    expect(result.current).toMatchObject({ isDeleting: false, errorMessage: '' });
  });

  it('shows the message of a failed delete, and clears it on the next try', async () => {
    PedalboardService.deletePlugin.mockRejectedValueOnce(Object.assign(
      new Error('plugin not found'),
      { status: 404 }
    ));
    const onDeleted = vi.fn();
    const result = renderPluginDelete({ plugin: GATE, onDeleted });

    act(() => result.current.deletePlugin());
    await flushPromises();

    expect(result.current).toMatchObject({ isDeleting: false, errorMessage: 'plugin not found' });
    expect(onDeleted).not.toHaveBeenCalled();

    act(() => result.current.deletePlugin());

    expect(result.current.errorMessage).toBe('');

    await flushPromises();

    expect(onDeleted).toHaveBeenCalledOnce();
  });

  it('sends one request while a delete runs', async () => {
    const result = renderPluginDelete({ plugin: GATE });

    act(() => result.current.deletePlugin());
    act(() => result.current.deletePlugin());
    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledOnce();
  });

  it('tells why a plugin without an id cannot be deleted', async () => {
    PedalboardService.deletePlugin.mockRestore();
    const result = renderPluginDelete({ plugin: { name: 'abGate' }, onDeleted: 'deleted' });

    act(() => result.current.deletePlugin());
    await flushPromises();

    expect(result.current.errorMessage).toBe('The plugin has no id');
  });

  it('deletes without a callback, and without params', async () => {
    const result = {};
    const Probe = () => {
      result.current = usePluginDelete();

      return null;
    };
    render(<Probe />);

    act(() => result.current.deletePlugin());
    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledExactlyOnceWith({ id: undefined });
    expect(result.current.isDeleting).toBe(false);
  });
});
