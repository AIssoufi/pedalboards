// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import PedalboardDetailsLoading from './index';

const LOADER_TEXT = 'Loading...';

it('shows the loader in the place of the details', () => {
  const { container } = render(<PedalboardDetailsLoading />);

  const place = container.firstElementChild;
  expect(place.className).toBe('pedalboard-details-loading');
  expect(place.contains(screen.getByText(LOADER_TEXT))).toBe(true);
});

it('leaves the status to the page', () => {
  render(<PedalboardDetailsLoading />);

  expect(screen.queryByRole('status')).toBeNull();
});

it('draws no box around the loader', () => {
  const { container } = render(<PedalboardDetailsLoading />);

  expect(container.querySelector('.details-state')).toBeNull();
});
