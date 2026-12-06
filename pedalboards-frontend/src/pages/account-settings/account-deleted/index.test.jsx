// Dependencies
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import AccountDeleted from '.';

it('says goodbye, focused, and leads back to the catalogue', () => {
  render(<MemoryRouter><AccountDeleted /></MemoryRouter>);

  const heading = screen.getByRole('heading', { level: 1, name: 'Your account is deleted' });

  expect(document.activeElement).toBe(heading);
  expect(screen.getByText('Your data is erased and you are signed out. Thanks for the music.')).toBeDefined();
  expect(screen.getByRole('link', { name: 'Back to the catalogue' }).getAttribute('href')).toBe('/plugins');
});
