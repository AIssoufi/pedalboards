// Dependencies
import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Components
import AddPlugin from '.';

describe('AddPlugin', () => {
  it('shows the empty form of a new plugin, with two sample controls', () => {
    const router = createMemoryRouter([{ path: '/plugins/new', element: <AddPlugin /> }], {
      initialEntries: ['/plugins/new']
    });
    render(<RouterProvider router={router} />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Add a plugin');
    expect(screen.getByRole('textbox', { name: 'Name' }).value).toBe('');
    expect(screen.getByRole('textbox', { name: 'Name of control 2' }).value).toBe('Blend 2');
    expect(screen.getByRole('button', { name: 'Create plugin' })).toBeTruthy();
  });
});
