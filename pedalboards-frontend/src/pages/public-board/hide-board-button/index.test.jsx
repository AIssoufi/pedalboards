// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import HideBoardButton from '.';

describe('HideBoardButton', () => {
  it('opens the window of the reason', () => {
    const onHide = vi.fn();
    render(<HideBoardButton onHide={onHide} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }));

    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('takes the focus when "Show it again" brings it back, never on the first render of the page', () => {
    const { unmount } = render(<HideBoardButton />);

    expect(document.activeElement).toBe(document.body);

    unmount();
    render(<HideBoardButton changeCount={2} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hide this board' }));
  });

  it.each([['no handler', undefined], ['a handler that is not a function', 'x']])('does nothing with %s', (description, onHide) => {
    render(<HideBoardButton onHide={onHide} />);

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }))).not.toThrow();
  });
});
