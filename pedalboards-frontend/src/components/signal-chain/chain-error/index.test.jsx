// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ChainError from '.';

// Constants
import { LOAD_ERROR_TEXT, RETRY_TEXT } from '../constants';

it('reads the failure alone, and asks again from its button', () => {
  const onRetry = vi.fn();
  render(<ChainError onRetry={onRetry} />);

  expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

  fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }));

  expect(onRetry).toHaveBeenCalledTimes(1);
  // The event stays here: the parent asks again without anything to read
  expect(onRetry).toHaveBeenCalledWith();
});

it.each([['no handler', undefined], ['a handler that is not a function', 'retry']])('does nothing on a click with %s', (_case, onRetry) => {
  render(<ChainError onRetry={onRetry} />);

  expect(() => fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }))).not.toThrow();
});
