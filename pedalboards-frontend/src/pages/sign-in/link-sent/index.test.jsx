// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import LinkSent from '.';

const getResendButton = () => screen.getByRole('button', { name: /Send the link again|Link sent again/ });

it('says where the link went and how long it works, with the focus on its heading', () => {
  render(<LinkSent email="lea@example.com" />);

  const heading = screen.getByRole('heading', { level: 2, name: 'Check your inbox' });
  expect(document.activeElement).toBe(heading);
  expect(screen.getByText(/We sent a sign-in link to/).textContent).toBe(
    'We sent a sign-in link to lea@example.com. It works once, for 15 minutes. Look in your spam folder if it does not arrive.'
  );
  expect(screen.getByRole('status').textContent).toBe('');
});

it('sends the link again', () => {
  const onResend = vi.fn();
  render(<LinkSent email="lea@example.com" onResend={onResend} />);

  fireEvent.click(getResendButton());

  expect(onResend).toHaveBeenCalledTimes(1);
});

it('rests once the link went again, and says so', () => {
  const onResend = vi.fn();
  render(<LinkSent email="lea@example.com" hasResent onResend={onResend} />);

  fireEvent.click(getResendButton());

  expect(getResendButton().textContent).toBe('Link sent again');
  expect(getResendButton().getAttribute('aria-disabled')).toBe('true');
  expect(screen.getByRole('status').textContent).toBe('We sent the link again.');
  expect(onResend).not.toHaveBeenCalled();
});

it('sends nothing while a request runs, and says that the link is on its way', () => {
  const onResend = vi.fn();
  render(<LinkSent isBusy onResend={onResend} />);

  fireEvent.click(screen.getByRole('button', { name: 'Sending the link…' }));

  expect(onResend).not.toHaveBeenCalled();
});

it('shows the message of a request that failed', () => {
  render(<LinkSent error="Too many sign-in links were asked." />);

  expect(screen.getByRole('alert').textContent).toBe('Too many sign-in links were asked.');
});

it('goes back to the form', () => {
  const onChangeEmail = vi.fn();
  render(<LinkSent onChangeEmail={onChangeEmail} />);

  fireEvent.click(screen.getByRole('button', { name: 'Use another email' }));

  expect(onChangeEmail).toHaveBeenCalledTimes(1);
});

it('works without props', () => {
  render(<LinkSent />);

  expect(() => {
    fireEvent.click(getResendButton());
    fireEvent.click(screen.getByRole('button', { name: 'Use another email' }));
  }).not.toThrow();
});
