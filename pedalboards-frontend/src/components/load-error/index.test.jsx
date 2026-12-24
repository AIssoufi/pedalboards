// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import LoadError from '.';

// Constants
import { RETRY_TEXT } from './constants';

const ERROR_TEXT = 'Could not load the rack.';

it('reads the failure alone, and asks again from its button', () => {
  const onRetry = vi.fn();
  render(<LoadError text={ERROR_TEXT} onRetry={onRetry} />);

  expect(screen.getByRole('alert').textContent).toBe(ERROR_TEXT);

  fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }));

  expect(onRetry).toHaveBeenCalledTimes(1);
  // The event stays here: the parent asks again without anything to read
  expect(onRetry).toHaveBeenCalledWith();
});

it.each([['no handler', undefined], ['a handler that is not a function', 'retry']])('does nothing on a click with %s', (_case, onRetry) => {
  render(<LoadError text={ERROR_TEXT} onRetry={onRetry} />);

  expect(() => fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }))).not.toThrow();
});

it('still offers to try again without a sentence', () => {
  render(<LoadError />);

  expect(screen.getByRole('alert').textContent).toBe('');
  expect(screen.getByRole('button', { name: RETRY_TEXT })).not.toBeNull();
});
