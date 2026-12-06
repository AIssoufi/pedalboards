// Dependencies
import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Components
import ProposePlugin from '.';

describe('ProposePlugin', () => {
  it('opens the form of a new proposal', () => {
    const router = createMemoryRouter([{ path: '/', element: <ProposePlugin /> }]);
    render(<RouterProvider router={router} />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Propose a plugin');
    expect(screen.getByRole('button', { name: 'Send for review' })).toBeTruthy();
  });
});
