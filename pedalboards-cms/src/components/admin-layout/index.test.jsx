// Dependencies
import { createMemoryRouter, RouterProvider, useOutletContext } from 'react-router';
import { fireEvent } from '@testing-library/react';

// Services
import { MemberService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';
import { leaveAdminFor } from '../../utils/site-sign-in';

// Components
import AdminLayout from '.';

vi.mock('../../utils/site-sign-in', async importOriginal => ({ ...await importOriginal(), leaveAdminFor: vi.fn() }));

// Page that shows the role of the member that the frame gives its outlet
const RoutePage = () => {
  const { member } = useOutletContext();

  return <h1>{member.role === 'owner' ? 'Page of the route' : `Page of the route for ${member.role}`}</h1>;
};

const ROUTES = [{
  element: <AdminLayout />,
  children: [{ path: '/plugins', element: <RoutePage /> }]
}];

const OWNER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', image: null, role: 'owner'
};

// Renders the frame on the list of the plugins, once the API answered
const renderLayout = async () => {
  const router = createMemoryRouter(ROUTES, { initialEntries: ['/plugins'] });
  const view = render(<RouterProvider router={router} />);
  await flushPromises();
  return view;
};

describe('AdminLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    leaveAdminFor.mockClear();
  });

  it('says that it checks who is signed in, until the API answers', () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter(ROUTES, { initialEntries: ['/plugins'] });
    const { getByRole, queryByText } = render(<RouterProvider router={router} />);

    expect(getByRole('status').textContent).toBe('Checking who is signed in…');
    expect(queryByText('Page of the route')).toBeNull();
  });

  it('shows the side bar of the owner, then the page of the route in the main area', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: OWNER });
    const { container } = await renderLayout();
    const [sidebar, main] = container.querySelector('.admin-layout').children;

    expect(sidebar.tagName).toBe('ASIDE');
    expect(sidebar.querySelector('.member-card').textContent).toBe('LMLéa MartinOwner');
    expect(main.tagName).toBe('MAIN');
    expect(main.textContent).toBe('Page of the route');
  });

  it('sends a person signed out to the sign-in of the site', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockRejectedValue({ status: 401 });
    const { getByRole, queryByText } = await renderLayout();

    expect(getByRole('heading', { level: 1 }).textContent).toBe('Sign in to open the admin');
    expect(leaveAdminFor).toHaveBeenCalledWith(expect.objectContaining({ isReplacing: true }));
    expect(queryByText('Page of the route')).toBeNull();
  });

  it.each([
    ['an author', 'author'],
    ['a member', 'member']
  ])('gives %s the author space, with the member in the outlet', async (title, role) => {
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: { ...OWNER, role } });
    const { container } = await renderLayout();

    expect(container.querySelector('.sidebar-badge').textContent).toBe('Author');
    expect(container.querySelector('.admin-main').textContent).toBe(`Page of the route for ${role}`);
  });

  it('keeps an account of an unknown role out', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: { ...OWNER, role: 'reviewer' } });
    const { getByRole, queryByText } = await renderLayout();

    expect(getByRole('heading', { level: 1 }).textContent).toBe('This account cannot open the admin');
    expect(queryByText(/Page of the route/)).toBeNull();
  });

  it('tells a suspended account why it cannot open the admin', async () => {
    vi.spyOn(MemberService, 'getSignedInMember').mockRejectedValue({ status: 403 });
    const { getByRole } = await renderLayout();

    expect(getByRole('heading', { level: 1 }).textContent).toBe('This account is suspended');
  });

  it('offers to ask again when the API gives no answer', async () => {
    vi.spyOn(MemberService, 'getSignedInMember')
      .mockRejectedValueOnce({ isNetworkError: true, requestLine: { method: 'GET', path: '/api/me' } })
      .mockResolvedValueOnce({ data: OWNER });
    const { getByRole, findByText } = await renderLayout();

    expect(getByRole('alert').textContent).toContain('The admin cannot tell who is signed in.');
    expect(getByRole('alert').textContent).toContain('GET /api/me failed, no answer');

    fireEvent.click(getByRole('button', { name: 'Try again' }));

    expect(await findByText('Page of the route')).toBeDefined();
  });
});
