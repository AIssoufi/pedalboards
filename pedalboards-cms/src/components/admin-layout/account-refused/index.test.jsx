// Utils
import { render } from '../../../test-utils';

// Components
import AccountRefused from '.';

describe('AccountRefused', () => {
  it('tells an account of another role that the admin is for the owner and the authors', () => {
    const { getByRole } = render(<AccountRefused />);

    expect(getByRole('heading', { level: 1 }).textContent).toBe('This account cannot open the admin');
    expect(getByRole('main').textContent).toContain('The admin is for the owner and the authors of Pedalboards.');
    expect(getByRole('link', { name: 'Back to the site' }).getAttribute('href')).toBe('http://localhost:3001');
    expect(getByRole('button', { name: 'Sign out' })).toBeDefined();
  });

  it('tells a suspended account why it cannot sign in', () => {
    const { getByRole } = render(<AccountRefused isSuspended />);

    expect(getByRole('heading', { level: 1 }).textContent).toBe('This account is suspended');
    expect(getByRole('main').textContent).toContain('A suspended account cannot sign in.');
  });
});
