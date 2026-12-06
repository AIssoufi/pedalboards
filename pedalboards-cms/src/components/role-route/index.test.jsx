// Dependencies
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';

// Utils
import { render } from '../../test-utils';
import { isOwner, usesAuthorSpace } from '../../utils/roles';

// Components
import RoleRoute from '.';

const OWNER = { id: 'member-1', role: 'owner' };
const AUTHOR = { id: 'member-2', role: 'author' };

// Renders a frame that gives the member to its outlet, as AdminLayout does, at an address
const renderAt = ({ member, path }) => {
  const routes = [{
    element: <Outlet context={{ member }} />,
    children: [
      { path: '/plugins', element: <RoleRoute canOpen={isOwner}><h1>Plugins</h1></RoleRoute> },
      { path: '/my-plugins', element: <RoleRoute canOpen={usesAuthorSpace}><h1>My plugins</h1></RoleRoute> },
      { path: '*', element: <RoleRoute /> }
    ]
  }];
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);

  return { ...view, router };
};

describe('RoleRoute', () => {
  it.each([
    [OWNER, '/plugins', 'Plugins'],
    [AUTHOR, '/my-plugins', 'My plugins']
  ])('shows a member %j the page of their role', (member, path, title) => {
    const { getByRole, router } = renderAt({ member, path });

    expect(getByRole('heading').textContent).toBe(title);
    expect(router.state.location.pathname).toBe(path);
  });

  it.each([
    [OWNER, '/my-plugins', '/plugins'],
    [AUTHOR, '/plugins', '/my-plugins'],
    [{ id: 'member-3', role: 'member' }, '/plugins', '/my-plugins']
  ])('sends %j from %s to the first page of their space', (member, path, home) => {
    const { router } = renderAt({ member, path });

    expect(router.state.location.pathname).toBe(home);
  });

  it.each([
    [OWNER, '/plugins'],
    [AUTHOR, '/my-plugins']
  ])('leads an unknown address home, for %j', (member, home) => {
    const { router } = renderAt({ member, path: '/unknown/page' });

    expect(router.state.location.pathname).toBe(home);
  });
});
