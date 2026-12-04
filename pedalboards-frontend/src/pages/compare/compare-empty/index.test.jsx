// Dependencies
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import CompareEmpty from '.';

it('says how to fill the table, with a link to the catalogue', () => {
  render(<MemoryRouter><CompareEmpty /></MemoryRouter>);

  expect(screen.getByText('Nothing to compare yet')).toBeDefined();
  expect(screen.getByText(/up to four plugins in the catalogue/)).toBeDefined();
  expect(screen.getByRole('link', { name: 'Browse the catalogue' }).getAttribute('href')).toBe('/plugins');
});
