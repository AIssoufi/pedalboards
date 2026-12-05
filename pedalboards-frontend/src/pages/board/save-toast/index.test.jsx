// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SaveToast from '.';

// Constants
import { SAVE_OUTCOMES } from '../constants';
import {
  ACCOUNT_FAILED_TEXT, ACCOUNT_FULL_TEXT, DISMISS_LABEL, SAVE_FAILED_TEXT, SESSION_ENDED_TEXT, TOAST_DURATION
} from './constants';

/**
 * Renders a toast inside a router, which its links need.
 *
 * @param {import('react').ReactElement} ui - The toast.
 * @returns The result of render.
 */
const renderInRouter = ui => render(ui, { wrapper: MemoryRouter });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SaveToast', () => {
  it('keeps an empty status region in the page while there is no notice', () => {
    renderInRouter(<SaveToast />);

    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    [SAVE_OUTCOMES.SAVED, 'Funky wah rig saved in this browser'],
    [SAVE_OUTCOMES.COPIED, 'Funky wah rig is now your pedalboard'],
    [SAVE_OUTCOMES.FAILED, SAVE_FAILED_TEXT],
    [SAVE_OUTCOMES.SAVED_TO_ACCOUNT, 'Funky wah rig saved to your account. My pedalboards'],
    [SAVE_OUTCOMES.ACCOUNT_FULL, `${ACCOUNT_FULL_TEXT} My pedalboards`],
    [SAVE_OUTCOMES.SESSION_ENDED, `${SESSION_ENDED_TEXT} Sign in`],
    [SAVE_OUTCOMES.ACCOUNT_FAILED, ACCOUNT_FAILED_TEXT]
  ])('reports the outcome %s', (outcome, text) => {
    renderInRouter(<SaveToast notice={{ outcome, count: 1 }} boardName="Funky wah rig" />);

    expect(screen.getByRole('status').textContent).toBe(text);
  });

  it('names a nameless board by the default name, in bold', () => {
    renderInRouter(<SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 1 }} boardName="  " />);

    expect(screen.getByRole('status').querySelector('strong').textContent).toBe('My pedalboard');
  });

  it.each([
    [SAVE_OUTCOMES.SAVED_TO_ACCOUNT, 'My pedalboards', '/me/boards'],
    [SAVE_OUTCOMES.ACCOUNT_FULL, 'My pedalboards', '/me/boards'],
    [SAVE_OUTCOMES.SESSION_ENDED, 'Sign in', '/signin?next=%2Fboard']
  ])('links the outcome %s to its page', (outcome, name, href) => {
    renderInRouter(<SaveToast notice={{ outcome, count: 1 }} boardName="Rig" />);

    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
  });

  it('shows nothing in the toast for an unknown outcome', () => {
    renderInRouter(<SaveToast notice={{ outcome: 'unknown', count: 1 }} boardName="Rig" />);

    expect(document.querySelector('.save-toast-text').textContent).toBe('');
  });

  it.each([SAVE_OUTCOMES.ACCOUNT_FULL, SAVE_OUTCOMES.SESSION_ENDED, SAVE_OUTCOMES.ACCOUNT_FAILED])('marks the failure %s', (outcome) => {
    renderInRouter(<SaveToast notice={{ outcome, count: 1 }} />);

    expect(document.querySelector('.save-toast-failed')).not.toBeNull();
  });

  it('marks a failure', () => {
    renderInRouter(<SaveToast notice={{ outcome: SAVE_OUTCOMES.FAILED, count: 1 }} />);

    expect(document.querySelector('.save-toast-failed')).not.toBeNull();
    expect(document.querySelector('.save-toast-tick')).toBeNull();
  });

  it('hides with its button', () => {
    const onDismiss = vi.fn();
    renderInRouter(<SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 1 }} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('hides by itself after a while, counted again from each new notice', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 1 }} onDismiss={onDismiss} />
    );

    vi.advanceTimersByTime(TOAST_DURATION - 1);
    rerender(<SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 2 }} onDismiss={onDismiss} />);
    vi.advanceTimersByTime(TOAST_DURATION - 1);

    expect(onDismiss).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler, without starting the time again on a new one', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const notice = { outcome: SAVE_OUTCOMES.SAVED, count: 1 };
    const { rerender } = render(<SaveToast notice={notice} onDismiss={first} />);

    vi.advanceTimersByTime(TOAST_DURATION / 2);
    rerender(<SaveToast notice={notice} onDismiss={latest} />);
    vi.advanceTimersByTime(TOAST_DURATION / 2);

    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('stops counting once the notice is gone', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 1 }} onDismiss={onDismiss} />
    );

    rerender(<SaveToast notice={null} onDismiss={onDismiss} />);
    vi.advanceTimersByTime(TOAST_DURATION);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('hides without a handler', () => {
    renderInRouter(<SaveToast notice={{ outcome: SAVE_OUTCOMES.SAVED, count: 1 }} />);

    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }));
    vi.advanceTimersByTime(TOAST_DURATION);

    expect(screen.getByRole('status')).toBeDefined();
  });
});
