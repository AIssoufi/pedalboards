// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import DetailsActions from '.';

it('toggles the favourite and the comparison', () => {
  const onFavouriteToggle = vi.fn();
  const onCompareToggle = vi.fn();
  render(<DetailsActions onFavouriteToggle={onFavouriteToggle} onCompareToggle={onCompareToggle} />);

  fireEvent.click(screen.getByRole('button', { name: 'Favourite' }));
  fireEvent.click(screen.getByRole('button', { name: 'Compare' }));

  expect(onFavouriteToggle).toHaveBeenCalledTimes(1);
  expect(onCompareToggle).toHaveBeenCalledTimes(1);
});

it.each([
  [{ isFavourite: true, isCompared: false }, ['true', 'false']],
  [{ isFavourite: false, isCompared: true }, ['false', 'true']],
  [{ isFavourite: 'yes', isCompared: 1 }, ['false', 'false']]
])('presses the buttons of %j', (states, expected) => {
  render(<DetailsActions {...states} onFavouriteToggle={() => {}} onCompareToggle={() => {}} />);

  expect([
    screen.getByRole('button', { name: 'Favourite' }).getAttribute('aria-pressed'),
    screen.getByRole('button', { name: 'Compare' }).getAttribute('aria-pressed')
  ]).toEqual(expected);
});

it('shows only the buttons that have a handler', () => {
  render(<DetailsActions onCompareToggle={() => {}} />);

  expect(screen.queryByRole('button', { name: 'Favourite' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Compare' })).toBeDefined();
});

it.each([{}, { onFavouriteToggle: 'toggle', onCompareToggle: null, onBoardToggle: 1 }])('renders nothing without a handler, for %j', (props) => {
  const { container } = render(<DetailsActions {...props} />);

  expect(container.innerHTML).toBe('');
});

describe('pedalboard', () => {
  it('puts the plugin on the board first, as the amber main action', () => {
    const onBoardToggle = vi.fn();
    render(<DetailsActions onBoardToggle={onBoardToggle} onFavouriteToggle={() => {}} onCompareToggle={() => {}} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map(button => button.textContent)).toEqual(['Add to my pedalboard', 'Favourite', 'Compare']);
    expect(buttons[0].classList.contains('board-button-primary')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Add to my pedalboard', pressed: false }));

    expect(onBoardToggle).toHaveBeenCalledTimes(1);
  });

  it('reads "On your board" once the plugin is on it', () => {
    render(<DetailsActions isOnBoard onBoardToggle={() => {}} />);

    expect(screen.getByRole('button', { name: 'On your board', pressed: true })).toBeDefined();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('shows no board button with a handler that is not a function', () => {
    render(<DetailsActions onBoardToggle="toggle" onCompareToggle={() => {}} />);

    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Compare']);
  });
});
