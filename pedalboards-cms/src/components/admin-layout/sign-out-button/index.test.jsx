// Dependencies
import { fireEvent } from '@testing-library/react';

// Services
import { MemberService } from '../../../services';

// Utils
import { flushPromises, render } from '../../../test-utils';
import { leaveAdminFor } from '../../../utils/site-sign-in';

// Components
import SignOutButton from '.';

vi.mock('../../../utils/site-sign-in', async importOriginal => ({ ...await importOriginal(), leaveAdminFor: vi.fn() }));

describe('SignOutButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    leaveAdminFor.mockClear();
  });

  it('ends the session and leaves for the site', async () => {
    vi.spyOn(MemberService, 'signOut').mockResolvedValue({});
    const { getByRole } = render(<SignOutButton className="sidebar-sign-out" />);
    const button = getByRole('button', { name: 'Sign out' });

    expect(button.className).toBe('sign-out-button sidebar-sign-out');

    fireEvent.click(button);
    await flushPromises();

    expect(leaveAdminFor).toHaveBeenCalledWith({ address: 'http://localhost:3001' });
  });

  it('says it is signing out while the session ends', () => {
    vi.spyOn(MemberService, 'signOut').mockImplementation(() => new Promise(() => {}));
    const { getByRole } = render(<SignOutButton />);

    fireEvent.click(getByRole('button', { name: 'Sign out' }));

    const button = getByRole('button', { name: 'Signing out…' });
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('says when the session could not end', async () => {
    vi.spyOn(MemberService, 'signOut').mockRejectedValue(new Error('no answer'));
    const { getByRole } = render(<SignOutButton />);

    fireEvent.click(getByRole('button', { name: 'Sign out' }));
    await flushPromises();

    expect(getByRole('alert').textContent).toBe('Could not sign out. Try again.');
    expect(leaveAdminFor).not.toHaveBeenCalled();
  });
});
