// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import BoardToast from '.';

// Constants
import { DISMISS_LABEL, TOAST_DURATION } from './constants';

// Contents of a page, as the builder and the page of a public board give theirs
const CONTENTS = Object.freeze({
  saved: { text: 'saved.', hasName: true, link: { to: '/me/boards', text: 'My pedalboards' } },
  copied: { text: 'is now yours', hasName: true },
  full: { text: 'Your account is full.', hasName: false, link: { to: '/me/boards', text: 'My pedalboards' } },
  failed: { text: 'Could not save.', hasName: false }
});
const FAILED_OUTCOMES = Object.freeze(['full', 'failed']);

/**
 * Renders a toast with the contents of the tests, inside a router, which its links need.
 *
 * @param {Object} [props] - Other props of the toast.
 * @returns The result of render.
 */
const renderToast = (props = {}) => render(
  <BoardToast contents={CONTENTS} failedOutcomes={FAILED_OUTCOMES} {...props} />,
  { wrapper: MemoryRouter }
);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('BoardToast', () => {
  it('keeps an empty status region in the page while there is no notice', () => {
    renderToast();

    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['saved', 'Funky wah rig saved. My pedalboards'],
    ['copied', 'Funky wah rig is now yours'],
    ['full', 'Your account is full. My pedalboards'],
    ['failed', 'Could not save.']
  ])('reports the outcome %s with its content', (outcome, text) => {
    renderToast({ notice: { outcome, count: 1 }, boardName: 'Funky wah rig' });

    expect(screen.getByRole('status').textContent).toBe(text);
  });

  it('names a nameless board by the default name, in bold', () => {
    renderToast({ notice: { outcome: 'copied', count: 1 }, boardName: '  ' });

    expect(screen.getByRole('status').querySelector('strong').textContent).toBe('My pedalboard');
  });

  it('ends the content with its link', () => {
    renderToast({ notice: { outcome: 'saved', count: 1 }, boardName: 'Rig' });

    expect(screen.getByRole('link', { name: 'My pedalboards' }).getAttribute('href')).toBe('/me/boards');
  });

  it.each([['unknown'], ['toString'], ['__proto__']])('shows nothing for the outcome %s, which the contents lack', (outcome) => {
    renderToast({ notice: { outcome, count: 1 }, boardName: 'Rig' });

    expect(document.querySelector('.board-toast-text').textContent).toBe('');
  });

  it('marks a failure, without a tick', () => {
    renderToast({ notice: { outcome: 'failed', count: 1 } });

    expect(document.querySelector('.board-toast-failed')).not.toBeNull();
    expect(document.querySelector('.board-toast-tick')).toBeNull();
  });

  it('marks a success with a tick', () => {
    renderToast({ notice: { outcome: 'copied', count: 1 } });

    expect(document.querySelector('.board-toast-failed')).toBeNull();
    expect(document.querySelector('.board-toast-tick')).not.toBeNull();
  });

  it('shows an empty success without contents or failed outcomes', () => {
    render(<BoardToast notice={{ outcome: 'saved', count: 1 }} contents={null} failedOutcomes={null} />);

    expect(document.querySelector('.board-toast-text').textContent).toBe('');
    expect(document.querySelector('.board-toast-failed')).toBeNull();
  });

  it('hides with its button', () => {
    const onDismiss = vi.fn();
    renderToast({ notice: { outcome: 'saved', count: 1 }, onDismiss });

    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('hides by itself after a while, counted again from each new notice', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<BoardToast notice={{ outcome: 'saved', count: 1 }} onDismiss={onDismiss} />);

    vi.advanceTimersByTime(TOAST_DURATION - 1);
    rerender(<BoardToast notice={{ outcome: 'saved', count: 2 }} onDismiss={onDismiss} />);
    vi.advanceTimersByTime(TOAST_DURATION - 1);

    expect(onDismiss).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler, without starting the time again on a new one', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const notice = { outcome: 'saved', count: 1 };
    const { rerender } = render(<BoardToast notice={notice} onDismiss={first} />);

    vi.advanceTimersByTime(TOAST_DURATION / 2);
    rerender(<BoardToast notice={notice} onDismiss={latest} />);
    vi.advanceTimersByTime(TOAST_DURATION / 2);

    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('stops counting once the notice is gone', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<BoardToast notice={{ outcome: 'saved', count: 1 }} onDismiss={onDismiss} />);

    rerender(<BoardToast notice={null} onDismiss={onDismiss} />);
    vi.advanceTimersByTime(TOAST_DURATION);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('hides without a handler', () => {
    renderToast({ notice: { outcome: 'saved', count: 1 } });

    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }));
    vi.advanceTimersByTime(TOAST_DURATION);

    expect(screen.getByRole('status')).toBeDefined();
  });
});
