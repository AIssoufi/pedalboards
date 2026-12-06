// Utils
import { render } from '../../../test-utils';
import { leaveAdminFor } from '../../../utils/site-sign-in';

// Components
import SignInRedirect from '.';

vi.mock('../../../utils/site-sign-in', async importOriginal => ({ ...await importOriginal(), leaveAdminFor: vi.fn() }));

// The sign-in of the site of the tests, which comes back to the page of the test
const SIGN_IN_ADDRESS = `http://localhost:3001/signin?next=${encodeURIComponent(window.location.href)}`;

describe('SignInRedirect', () => {
  afterEach(() => {
    leaveAdminFor.mockClear();
  });

  it('leaves for the sign-in of the site, which comes back to this page', () => {
    render(<SignInRedirect />);

    expect(leaveAdminFor).toHaveBeenCalledWith({ address: SIGN_IN_ADDRESS, isReplacing: true });
  });

  it('keeps a link to the sign-in', () => {
    const { getByRole } = render(<SignInRedirect />);

    expect(getByRole('heading', { level: 1 }).textContent).toBe('Sign in to open the admin');
    expect(getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe(SIGN_IN_ADDRESS);
  });
});
