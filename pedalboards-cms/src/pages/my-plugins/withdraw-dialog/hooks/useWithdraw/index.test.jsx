// Dependencies
import { act } from 'react';

// Services
import { SubmissionService } from '../../../../../services';

// Utils
import { flushPromises, render } from '../../../../../test-utils';

// Hooks
import useWithdraw from '.';

const OPEN = { id: 'proposal-1', name: 'LM Tape Echo', isRejected: false };

// Renders the hook in a component and keeps its last result in `result.current`
const renderWithdraw = (params) => {
  const result = {};
  const Probe = () => {
    result.current = useWithdraw(params);

    return null;
  };
  render(<Probe />);

  return result;
};

describe('useWithdraw', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('withdraws the proposal once, then gives it to its callback', async () => {
    const withdraw = vi.spyOn(SubmissionService, 'withdraw').mockResolvedValue({ msg: 'proposal deleted' });
    const onWithdrawn = vi.fn();
    const result = renderWithdraw({ withdrawal: OPEN, onWithdrawn });

    act(() => result.current.withdraw());
    act(() => result.current.withdraw());

    expect(result.current.isWithdrawing).toBe(true);

    await flushPromises();

    expect(withdraw).toHaveBeenCalledTimes(1);
    expect(withdraw).toHaveBeenCalledWith('proposal-1');
    expect(result.current).toMatchObject({ isWithdrawing: false, errorMessage: '' });
    expect(onWithdrawn).toHaveBeenCalledWith(OPEN);
  });

  it('tells why the API refused, and clears it on the next try', async () => {
    vi.spyOn(SubmissionService, 'withdraw')
      .mockRejectedValueOnce(new Error('proposal not found'))
      .mockImplementationOnce(() => new Promise(() => {}));
    const result = renderWithdraw({ withdrawal: OPEN });

    act(() => result.current.withdraw());
    await flushPromises();

    expect(result.current).toMatchObject({ isWithdrawing: false, errorMessage: 'proposal not found' });

    act(() => result.current.withdraw());

    expect(result.current.errorMessage).toBe('');
  });

  it('runs without parameters', async () => {
    const withdraw = vi.spyOn(SubmissionService, 'withdraw').mockResolvedValue({});
    const result = renderWithdraw();

    act(() => result.current.withdraw());
    await flushPromises();

    expect(withdraw).toHaveBeenCalledWith(undefined);
    expect(result.current.isWithdrawing).toBe(false);
  });
});
