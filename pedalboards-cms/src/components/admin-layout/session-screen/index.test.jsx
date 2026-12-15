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

  it('shows the mark of the logo right before the name, at the proportions of the logo', () => {
    const { container } = render(<SessionScreen />);
    const brand = container.querySelector('.session-screen-brand');
    const mark = brand.firstChild;

    expect(mark.tagName.toLowerCase()).toBe('svg');
    expect(mark.getAttribute('class')).toBe('logo-mark');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    // 1.4 times the 18 px name, as the 28 px mark of the side bar is to its 20 px name
    expect(mark.getAttribute('width')).toBe('25.2');
    expect(mark.getAttribute('height')).toBe('25.2');
    expect(mark.nextSibling.textContent).toBe('Pedalboards');
    expect(brand.querySelector('.session-screen-led')).toBeNull();
  });

  it('shows the logo alone without texts', () => {
    const { container } = render(<SessionScreen />);

    expect(container.querySelector('.session-screen-card').textContent).toBe('PedalboardsAdmin');
  });
});
