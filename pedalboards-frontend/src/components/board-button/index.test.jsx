// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import BoardButton from '.';

// Constants
import { BOARD_BUTTON_VARIANTS } from './constants';

describe('BoardButton', () => {
  it('adds a plugin of a card, named after it', () => {
    const onToggle = vi.fn();
    render(<BoardButton title="AutoFilter" onToggle={onToggle} />);

    const button = screen.getByRole('button', { name: 'Add to board, AutoFilter', pressed: false });
    expect(button.textContent).toBe('Add to board');
    expect(button.classList.contains('board-button-compact')).toBe(true);

    fireEvent.click(button);

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('is pressed once the plugin is on the board, and takes it out', () => {
    const onToggle = vi.fn();
    render(<BoardButton title="AutoFilter" isOnBoard onToggle={onToggle} />);

    const button = screen.getByRole('button', { name: 'On your board, AutoFilter', pressed: true });
    expect(button.textContent).toBe('On your board');

    fireEvent.click(button);

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('is a secondary action of the plugin page, named by its text', () => {
    render(<BoardButton variant={BOARD_BUTTON_VARIANTS.SECONDARY} className="details-board" />);

    const button = screen.getByRole('button', { name: 'Add to my pedalboard', pressed: false });
    expect(button.hasAttribute('aria-label')).toBe(false);
    expect(button.className).toBe('board-button board-button-secondary details-board');
  });

  it('ignores a click without a handler', () => {
    render(<BoardButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Add to board' }));

    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false');
  });

  it.each([['true'], [1]])('stays off the board for the value %j', (isOnBoard) => {
    render(<BoardButton isOnBoard={isOnBoard} />);

    expect(screen.getByRole('button', { name: 'Add to board', pressed: false })).toBeDefined();
  });
});
