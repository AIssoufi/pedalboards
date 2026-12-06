// Utils
import { render } from '../../../test-utils';

// Components
import SessionScreen from '.';

describe('SessionScreen', () => {
  it('shows the logo, a heading, a sentence and the actions', () => {
    const { container, getByRole } = render(
      <SessionScreen title="Sign in to open the admin" text="You sign in on the site.">
        <a href="/signin">Sign in</a>
      </SessionScreen>
    );

    expect(container.querySelector('.session-screen-brand').textContent).toBe('PedalboardsAdmin');
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Sign in to open the admin');
    expect(container.querySelector('.session-screen-text').textContent).toBe('You sign in on the site.');
    expect(getByRole('link', { name: 'Sign in' })).toBeDefined();
    expect(getByRole('main').getAttribute('aria-busy')).toBe('false');
  });

  it('reads the sentence out as a status while it checks, without a heading', () => {
    const { getByRole, queryByRole } = render(<SessionScreen text="Checking who is signed in…" isBusy />);

    expect(getByRole('status').textContent).toBe('Checking who is signed in…');
    expect(getByRole('main').getAttribute('aria-busy')).toBe('true');
    expect(queryByRole('heading')).toBeNull();
  });

  it('shows the logo alone without texts', () => {
    const { container } = render(<SessionScreen />);

    expect(container.querySelector('.session-screen-card').textContent).toBe('PedalboardsAdmin');
  });
});
