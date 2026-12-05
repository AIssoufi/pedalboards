// Services
import { PedalboardService } from '../../../../../../services';

// Utils
import { flushPromises, render } from '../../../../../../test-utils';

// Hooks
import useSignedInOwner from './index';

// Renders the hook in a component and keeps its last result in `result.current`
const renderSignedInOwner = () => {
  const result = {};
  const Probe = () => {
    result.current = useSignedInOwner();

    return null;
  };
  const view = render(<Probe />);

  return { result, unmount: view.unmount };
};

describe('useSignedInOwner', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'getSignedInOwner')
      .mockResolvedValue({ msg: 'signed-in owner', data: { email: 'ada@example.com' } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('checks the session, then gives the email of the owner', async () => {
    const hook = renderSignedInOwner();

    expect(hook.result.current).toEqual({ status: 'checking', email: '' });

    await flushPromises();

    expect(hook.result.current).toEqual({ status: 'signed-in', email: 'ada@example.com' });
    expect(PedalboardService.getSignedInOwner).toHaveBeenCalledOnce();
  });

  it('keeps the session signed in when the answer has no email', async () => {
    PedalboardService.getSignedInOwner.mockResolvedValue({ data: {} });
    const hook = renderSignedInOwner();

    await flushPromises();

    expect(hook.result.current).toEqual({ status: 'signed-in', email: '' });
  });

  it.each([
    ['refuses the token', Object.assign(new Error('sign in'), { status: 401 })],
    ['gives no answer', Object.assign(new Error('No answer'), { isNetworkError: true })],
    ['fails', new Error('Unexpected')]
  ])('leaves the session unconfirmed when the API %s', async (title, failure) => {
    PedalboardService.getSignedInOwner.mockRejectedValue(failure);
    const hook = renderSignedInOwner();

    await flushPromises();

    expect(hook.result.current).toEqual({ status: 'unconfirmed', email: '' });
  });

  it('ignores an answer that comes once it is gone', async () => {
    const hook = renderSignedInOwner();

    hook.unmount();
    await flushPromises();

    expect(hook.result.current).toEqual({ status: 'checking', email: '' });
    expect(console.error).not.toHaveBeenCalled();
  });
});
