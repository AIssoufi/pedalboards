// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import OwnerControls from '.';

describe('OwnerControls', () => {
  it('offers to hide a shown board', () => {
    const onHide = vi.fn();
    const onShow = vi.fn();
    render(<OwnerControls onHide={onHide} onShow={onShow} />);

    const region = screen.getByRole('region', { name: 'Owner controls' });
    fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }));

    expect(region.textContent).toContain('As the owner, you can hide this board from the public.');
    expect(onHide).toHaveBeenCalledTimes(1);
    expect(onShow).not.toHaveBeenCalled();
  });

  it('shows the reason of a hidden board, and offers to show it again', () => {
    const onHide = vi.fn();
    const onShow = vi.fn();
    render(<OwnerControls isHidden reason="Spam." onHide={onHide} onShow={onShow} />);

    fireEvent.click(screen.getByRole('button', { name: 'Show it again' }));

    expect(screen.getByRole('region').textContent).toContain('Hidden from the public: Spam.');
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(onHide).not.toHaveBeenCalled();
  });

  it('does nothing more while the board is shown again, and reads out an error and a message', () => {
    const onShow = vi.fn();
    render(<OwnerControls isHidden isShowing error="Could not show the board again." message="Done." onShow={onShow} />);

    const button = screen.getByRole('button', { name: 'Showing…' });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onShow).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Could not show the board again.');
    expect(screen.getByRole('status').textContent).toBe('Done.');
  });

  it('gives the focus to its button after a change, never on its first render', () => {
    const { rerender } = render(<OwnerControls changeCount={2} />);

    expect(document.activeElement).toBe(document.body);

    rerender(<OwnerControls isHidden reason="Spam." changeCount={3} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show it again' }));
  });

  it.each([
    ['a reason that is not a text', { isHidden: true, reason: 42 }],
    ['handlers that are not functions', { onHide: 'x', onShow: 'x' }],
    ['blank texts', { error: ' ', message: ' ' }]
  ])('tolerates %s', (description, props) => {
    render(<OwnerControls {...props} />);

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('alert').textContent).toBe('');
    expect(screen.getByRole('status').textContent).toBe('');
  });
});
