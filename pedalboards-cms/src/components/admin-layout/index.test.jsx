// Dependencies
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Components
import AdminLayout from '.';

const ROUTES = [{
  element: <AdminLayout />,
  children: [{ path: '/plugins', element: <h1>Page of the route</h1> }]
}];

describe('AdminLayout', () => {
  it('shows the side bar, then the page of the route in the main area', () => {
    const router = createMemoryRouter(ROUTES, { initialEntries: ['/plugins'] });
    const { container } = render(<RouterProvider router={router} />);
    const [sidebar, main] = container.querySelector('.admin-layout').children;

    expect(sidebar.tagName).toBe('ASIDE');
    expect(main.tagName).toBe('MAIN');
    expect(main.textContent).toBe('Page of the route');
  });
});
