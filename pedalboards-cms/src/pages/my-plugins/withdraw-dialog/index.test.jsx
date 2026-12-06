// Dependencies
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react';

// Services
import { SubmissionService } from '../../../services';

// Utils
import { flushPromises, render } from '../../../test-utils';

// Components
import WithdrawDialog from '.';

const OPEN = { id: 'proposal-1', name: 'LM Tape Echo', isRejected: false };
const REJECTED = { id: 'proposal-3', name: 'LM Ring', isRejected: true };

const clickButton = name => act(async () => {
  fireEvent.click(screen.getByRole('button', { name }));
});

describe('WithdrawDialog', () => {
  beforeEach(() => {
    vi.spyOn(SubmissionService, 'withdraw').mockResolvedValue({ msg: 'proposal deleted' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks before an open proposal is withdrawn, with the focus on "Keep it"', () => {
    render(<WithdrawDialog withdrawal={OPEN} />);

    const dialog = screen.getByRole('alertdialog', { name: 'Withdraw the proposal of LM Tape Echo?' });

    expect(dialog.textContent).toContain('A live plugin stays as it is.');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.getByRole('button', { name: 'Withdraw' }).dataset.tone).toBe('danger');
  });

  it('asks before a rejected proposal is deleted', () => {
    render(<WithdrawDialog withdrawal={REJECTED} />);

    expect(screen.getByRole('alertdialog', { name: 'Delete the proposal of LM Ring?' }).textContent)
      .toContain('This cannot be undone.');
  });

  it('keeps the proposal with "Keep it" and with Escape', async () => {
    const onKeep = vi.fn();
    render(<WithdrawDialog withdrawal={OPEN} onKeep={onKeep} />);

    await clickButton('Keep it');
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(onKeep).toHaveBeenCalledTimes(2);
    expect(SubmissionService.withdraw).not.toHaveBeenCalled();
  });

  it('withdraws the proposal once, then gives it to its callback', async () => {
    const onWithdrawn = vi.fn();
    render(<WithdrawDialog withdrawal={OPEN} onWithdrawn={onWithdrawn} />);

    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));

    expect(screen.getByRole('button', { name: 'Keep it' }).getAttribute('aria-disabled')).toBe('true');

    await flushPromises();

    expect(SubmissionService.withdraw).toHaveBeenCalledTimes(1);
    expect(SubmissionService.withdraw).toHaveBeenCalledWith('proposal-1');
    expect(onWithdrawn).toHaveBeenCalledWith(OPEN);
  });

  it('tells why the withdrawal failed, and lets the member try again', async () => {
    SubmissionService.withdraw.mockRejectedValueOnce(new Error('this proposal can no longer change'));
    render(<WithdrawDialog withdrawal={OPEN} />);

    await clickButton('Withdraw');
    await flushPromises();

    expect(screen.getByRole('alertdialog').textContent).toContain('this proposal can no longer change');

    await clickButton('Withdraw');
    await flushPromises();

    expect(SubmissionService.withdraw).toHaveBeenCalledTimes(2);
  });

  it('runs without callbacks', async () => {
    render(<WithdrawDialog withdrawal={OPEN} />);

    await clickButton('Keep it');
    await clickButton('Withdraw');
    await flushPromises();

    expect(SubmissionService.withdraw).toHaveBeenCalledTimes(1);
  });

  it.each([null, undefined, { name: 'No id' }])('shows nothing for %j', withdrawal => {
    render(<WithdrawDialog withdrawal={withdrawal} />);

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
