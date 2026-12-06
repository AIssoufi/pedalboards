// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import HiddenBoardBanner from '.';

describe('HiddenBoardBanner', () => {
  it('shows the reason of a hidden board, and offers to show it again', () => {
    const onShow = vi.fn();
    render(<HiddenBoardBanner reason="Spam." onShow={onShow} />);

    fireEvent.click(screen.getByRole('button', { name: 'Show it again' }));

    expect(screen.getByRole('region', { name: 'Hidden board' }).textContent).toContain('Hidden from the public: Spam.');
    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it('does nothing more while the board is shown again, and reads out an error', () => {
    const onShow = vi.fn();
    render(<HiddenBoardBanner reason="Spam." isShowing error="Could not show the board again." onShow={onShow} />);

    const button = screen.getByRole('button', { name: 'Showing…' });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onShow).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Could not show the board again.');
  });

  it('takes the focus when a hiding brings it, never on the first render of the page', () => {
    const { unmount } = render(<HiddenBoardBanner reason="Spam." />);

    expect(document.activeElement).toBe(document.body);

    unmount();
    render(<HiddenBoardBanner reason="Spam." changeCount={1} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show it again' }));
  });

  it.each([
    ['a reason that is not a text', { reason: 42 }],
    ['a handler that is not a function', { onShow: 'x' }],
    ['a blank error', { error: ' ' }],
    ['a count that is not a number', { changeCount: 'x' }]
  ])('tolerates %s', (description, props) => {
    render(<HiddenBoardBanner {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Show it again' }));

    expect(screen.getByRole('region').textContent).toContain('Hidden from the public:');
    expect(screen.getByRole('alert').textContent).toBe('');
  });
});
