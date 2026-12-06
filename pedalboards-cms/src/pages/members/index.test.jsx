// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { CommunityService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import Members from '.';

const OWNER = {
  id: 'member-owner',
  name: 'Issoufi ADAM',
  email: 'contact@issoufi.fr',
  role: 'owner',
  status: 'active',
  createdAt: '2026-10-01T12:00:00.000Z',
  boardCount: 6,
  pluginCount: 0
};
const TOM = {
  ...OWNER, id: 'member-tom', name: 'Tom Becker', email: 'tom@example.com', role: 'member', boardCount: 7
};

// Renders the page, once the API answered
const renderPage = async () => {
  const router = createMemoryRouter([{ path: '/members', element: <Members /> }], { initialEntries: ['/members'] });
  const view = render(<RouterProvider router={router} />);
  await flushPromises();

  return view;
};

const readNames = container => Array.from(container.querySelectorAll('.member-row-name'), name => name.textContent);

describe('Members', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says that the members load, until the API answers', () => {
    vi.spyOn(CommunityService, 'listMembers').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter([{ path: '/members', element: <Members /> }], { initialEntries: ['/members'] });
    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelector('[role="status"]').textContent).toBe('Loading the members…');
  });

  it('shows the title, the count and every member, the owner without actions', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const { container } = await renderPage();

    expect(container.querySelector('.members-eyebrow').textContent).toBe('Community');
    expect(container.querySelector('h1').textContent).toBe('Members');
    expect(container.querySelector('h1').getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('.members-count').textContent).toBe('2 members');
    expect(Array.from(container.querySelectorAll('thead th'), cell => cell.textContent))
      .toEqual(['Member', 'Role', 'Boards', 'Plugins', 'Status', 'Actions']);
    expect(readNames(container)).toEqual(['Issoufi ADAM', 'Tom Becker']);
    expect(container.querySelector('.member-row-you').textContent).toBe('You');
    expect(container.querySelector('.members-footer').textContent).toMatch(/^A suspended member can no longer sign in/);
  });

  it('searches the members as the owner types, trimmed', async () => {
    const listMembers = vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const { container } = await renderPage();

    listMembers.mockResolvedValue({ data: { members: [TOM], total: 1 } });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search members' }), { target: { value: ' tom ' } });
    await flushPromises();

    expect(listMembers).toHaveBeenLastCalledWith('tom');
    expect(readNames(container)).toEqual(['Tom Becker']);
    expect(container.querySelector('.members-count').textContent).toBe('1 member');
  });

  it('tells that no member matches a search', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [], total: 0 } });
    const { container } = await renderPage();

    expect(container.querySelector('.members-empty').textContent).toBe('No member matches this search.');
  });

  it('makes a member an author, then shows it in their row and in a toast', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const changeMember = vi.spyOn(CommunityService, 'changeMember').mockResolvedValue({ data: { ...TOM, role: 'author' } });
    const { container } = await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Make author, Tom Becker' }));
    await flushPromises();

    expect(changeMember).toHaveBeenCalledWith({ id: 'member-tom', change: { role: 'author' } });
    expect(container.querySelectorAll('tbody tr')[1].children[1].textContent).toBe('Plugin author');
    expect(screen.getByRole('button', { name: 'Remove author role, Tom Becker' })).not.toBeNull();
    expect(container.querySelector('.toast-region').textContent).toContain('Tom Becker can now propose plugins');
  });

  it('asks for the reason of a suspension, then suspends the member with it', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const changeMember = vi.spyOn(CommunityService, 'changeMember').mockResolvedValue({ data: { ...TOM, status: 'suspended' } });
    const { container } = await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Suspend Tom Becker?' });
    const field = screen.getByRole('textbox', { name: 'Reason, sent to the member' });
    expect(dialog.textContent).toContain('They get an email with your reason and the address to appeal.');
    expect(document.activeElement).toBe(field);
    expect(changeMember).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: '  Spam in every board.  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    await flushPromises();

    expect(changeMember).toHaveBeenCalledWith({ id: 'member-tom', change: { status: 'suspended', reason: 'Spam in every board.' } });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(container.querySelectorAll('tbody tr')[1].querySelector('.status-pill').textContent).toBe('Suspended');
    expect(screen.getByRole('button', { name: 'Restore, Tom Becker' })).not.toBeNull();
    expect(container.querySelector('.toast-region').textContent).toContain('Tom Becker is suspended. They get an email with your reason.');
  });

  it('waits for a reason that is not blank', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const changeMember = vi.spyOn(CommunityService, 'changeMember');
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reason, sent to the member' }), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    await flushPromises();

    expect(changeMember).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Suspend' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('closes the window on Cancel without suspending, and starts the next one empty', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    const changeMember = vi.spyOn(CommunityService, 'changeMember');
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reason, sent to the member' }), { target: { value: 'Spam.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(changeMember).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }));

    expect(screen.getByRole('textbox', { name: 'Reason, sent to the member' }).value).toBe('');
  });

  it('restores a member at once, and tells that they get an email', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, { ...TOM, status: 'suspended' }], total: 2 } });
    const changeMember = vi.spyOn(CommunityService, 'changeMember').mockResolvedValue({ data: TOM });
    const { container } = await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Restore, Tom Becker' }));
    await flushPromises();

    expect(changeMember).toHaveBeenCalledWith({ id: 'member-tom', change: { status: 'active' } });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(container.querySelector('.toast-region').textContent).toContain('Tom Becker is restored. They get an email.');
  });

  it('keeps the window open with the reason when the suspension fails, and tells why there only', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    vi.spyOn(CommunityService, 'changeMember').mockRejectedValue(Object.assign(new Error('member not found'), { status: 404 }));
    const { container } = await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reason, sent to the member' }), { target: { value: 'Spam.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    await flushPromises();

    const dialog = screen.getByRole('alertdialog');
    expect(dialog.querySelector('[role="alert"]').textContent).toBe('member not found');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: 'Reason, sent to the member' }).value).toBe('Spam.');
    expect(container.querySelectorAll('tbody tr')[1].querySelector('.status-pill').textContent).toBe('Active');
    expect(container.querySelector('.toast-region').textContent).not.toContain('suspended');
  });

  it('tells why a change failed on the page, and keeps the row as it was', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [OWNER, TOM], total: 2 } });
    vi.spyOn(CommunityService, 'changeMember').mockRejectedValue(Object.assign(new Error('member not found'), { status: 404 }));
    const { container } = await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Make author, Tom Becker' }));
    await flushPromises();

    expect(container.querySelector('[role="alert"]').textContent).toBe('member not found');
    expect(container.querySelectorAll('tbody tr')[1].children[1].textContent).toBe('Member');
    expect(container.querySelector('.toast-region').textContent).toBe('');
  });

  it('offers to try again when the API gives no answer', async () => {
    const listMembers = vi.spyOn(CommunityService, 'listMembers')
      .mockRejectedValueOnce(Object.assign(new Error('The plugin service is not responding'), { isNetworkError: true }))
      .mockResolvedValue({ data: { members: [OWNER], total: 1 } });
    const { container } = await renderPage();

    expect(container.textContent).toContain('The members could not load.');

    fireEvent.click(container.querySelector('.api-unreachable button'));
    await flushPromises();

    expect(listMembers).toHaveBeenCalledTimes(2);
    expect(readNames(container)).toEqual(['Issoufi ADAM']);
  });
});
