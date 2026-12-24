// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import CatalogueError from '.';

// Constants
import { ISSUES_URL } from '../../../constants/repository';

it('alerts that the library is unplugged, with the failed request', () => {
  render(<CatalogueError page={3} status={503} />);
  const alert = screen.getByRole('alert');

  expect(alert.className).toBe('state-panel state-panel-error');
  expect(screen.getByText('Connection lost')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'The plugin library is unplugged' })).toBeDefined();
  expect(screen.getByText('Could not load the plugins. Check your connection and try again.')).toBeDefined();
  expect(screen.getByText('GET /api/plugins?page=3 failed, status 503')).toBeDefined();
});

it('says when no answer came', () => {
  render(<CatalogueError page={1} status={null} />);

  expect(screen.getByText('GET /api/plugins?page=1 failed, no answer')).toBeDefined();
});

it('repeats the request', () => {
  const onRetry = vi.fn();
  render(<CatalogueError onRetry={onRetry} />);

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('links to the issues of the repository', () => {
  render(<CatalogueError />);

  expect(screen.getByRole('link', { name: 'Report the problem' }).getAttribute('href')).toBe(ISSUES_URL);
});

it('draws the unplugged pedal, hidden from screen readers', () => {
  const { container } = render(<CatalogueError />);
  const pedal = container.querySelector('.ghost-pedal');

  expect(pedal.className).toContain('ghost-pedal-strong');
  expect(pedal.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(pedal.querySelector('.ghost-pedal-plate').textContent).toBe('API');
});

it('keeps its button and its chip without props', () => {
  render(<CatalogueError />);

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(screen.getByText('GET /api/plugins?page=1 failed, no answer')).toBeDefined();
});
