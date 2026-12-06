// Dependencies
import {
  act, fireEvent, render, screen, waitFor, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import {
  MemoryRouter, Route, Routes, useLocation
} from 'react-router';

// Redux
import setupStore from '../../redux/store';
import { selectAccount } from '../../redux/account/slice';

// Components
import AccountSettings from '.';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';

// Utils
import { jsonResponse } from '../../test-utils/fetch';
import { leaveForProvider } from '../../utils/provider-redirect';

vi.mock('../../utils/provider-redirect', async importOriginal => ({
  ...(await importOriginal()),
  leaveForProvider: vi.fn()
}));

const PROFILE = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', image: null, role: 'member'
};
const SIGNED_IN = {
  status: ACCOUNT_STATUS.SIGNED_IN, member: { name: 'Léa Martin', email: 'lea@example.com', role: 'member' }
};
const SIGNED_OUT = { status: ACCOUNT_STATUS.SIGNED_OUT, member: null };
const GITHUB = {
  id: 'link-1', providerId: 'github', accountId: '4242', createdAt: '2026-12-01T10:00:00.000Z'
};

// Lets the answers of the requests started so far reach the page
const flushAnswers = () => act(async () => {});

/**
 * Answers each request by its method and path.
 *
 * @param {Record<string, Object | ((init: Object) => Object)>} routes - Answers, by `METHOD /path`.
 */
const answerRoutes = (routes) => {
  vi.spyOn(window, 'fetch').mockImplementation(async (url, init) => {
    const { pathname } = new URL(url, 'http://localhost');
    const key = `${init?.method ?? 'GET'} ${pathname}`;
    const route = routes[key];
    if (!route) throw new TypeError(`No answer for ${key}`);
    return typeof route === 'function' ? route(init) : route;
  });
};

/**
 * Answers of a member whose data loads.
 *
 * @param {Object} [params]
 * @param {Object} [params.profile] - Their profile.
 * @param {Object} [params.more] - Other answers.
 * @returns {Record<string, Object>} The answers.
 */
const memberRoutes = ({ profile = PROFILE, more = {} } = {}) => ({
  'GET /api/me': jsonResponse({ body: { data: profile } }),
  'GET /api/auth/list-accounts': jsonResponse({ body: [GITHUB] }),
  ...more
});

describe('AccountSettings', () => {
  let location;
  let store;

  // Keeps the location shown for the assertions
  const LocationSpy = () => {
    location = useLocation();
    return null;
  };

  /**
   * Renders the page for a visitor.
   *
   * @param {Object} [params]
   * @param {Object} [params.account] - Session of the visitor, signed in by default.
   * @param {string} [params.entry] - Address of the page.
   */
  const renderPage = async ({ account = SIGNED_IN, entry = '/me/settings' } = {}) => {
    store = setupStore({ preloadedState: { account } });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[entry]}>
          <LocationSpy />
          <Routes>
            <Route path="/me/settings" element={<AccountSettings />} />
            <Route path="/signin" element={<p>Sign in</p>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );
    await flushAnswers();
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the sections of the account, linked from the side list', async () => {
    answerRoutes(memberRoutes());
    await renderPage();

    expect(document.title).toBe('Account settings - Pedalboards');
    expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
    expect(screen.getByRole('heading', { level: 1, name: 'Account settings' }).getAttribute('tabindex')).toBe('-1');
    const nav = screen.getByRole('navigation', { name: 'Your account' });
    expect(within(nav).getAllByRole('link').map(link => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Profile', '#profile'],
      ['Sign-in methods', '#sign-in-methods'],
      ['Plugins', '#plugins'],
      ['Your data', '#your-data'],
      ['Delete the account', '#delete-account']
    ]);
    expect(within(nav).getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('textbox', { name: 'Display name' }).value).toBe('Léa Martin');
    expect(screen.getByRole('button', { name: 'Disconnect GitHub' })).toBeDefined();
    expect(screen.getByText('lea@example.com')).toBeDefined();
  });

  it('downloads the data from a plain link, and explains its use', async () => {
    answerRoutes(memberRoutes());
    await renderPage();

    const data = screen.getByRole('region', { name: 'Your data' });
    const download = within(data).getByRole('link', { name: 'Download my data (JSON)' });

    expect(download.getAttribute('href')).toBe('/api/me/export');
    expect(download.hasAttribute('download')).toBe(true);
    expect(within(data).getByRole('link', { name: 'How your data is used' }).getAttribute('href')).toBe('/privacy');
  });

  it('invites a member to propose a plugin in the author space of the admin', async () => {
    answerRoutes(memberRoutes());
    await renderPage();

    const plugins = screen.getByRole('region', { name: 'Plugins' });

    expect(plugins.textContent).toContain('Missing a plugin? Propose it');
    expect(within(plugins).getAllByRole('link').map(link => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Propose a plugin', 'http://localhost:3002/my-plugins/new']
    ]);
    expect(screen.getByRole('region', { name: 'Your data' }).textContent).toContain('the plugins you proposed');
    expect(screen.getByRole('region', { name: 'Delete the account' }).textContent)
      .toContain('Plugins already in the library stay, credited to a former member.');
  });

  it('tells an author that their changes go through a review, and links to their plugins', async () => {
    answerRoutes(memberRoutes({ profile: { ...PROFILE, role: 'author' } }));
    await renderPage({ account: { ...SIGNED_IN, member: { ...SIGNED_IN.member, role: 'author' } } });

    const plugins = screen.getByRole('region', { name: 'Plugins' });

    expect(plugins.textContent).toContain('You are the author of plugins in the library.');
    expect(within(plugins).getByRole('link', { name: 'My plugins' }).getAttribute('href')).toBe('http://localhost:3002/my-plugins');
  });

  it.each([[1, 'You are the author of 1 plugin.'], [2, 'You are the author of 2 plugins.']])('tells an author of %i plugins their count, with no other request', async (pluginCount, text) => {
    answerRoutes(memberRoutes({ profile: { ...PROFILE, role: 'author', pluginCount } }));
    await renderPage({ account: { ...SIGNED_IN, member: { ...SIGNED_IN.member, role: 'author' } } });

    const plugins = screen.getByRole('region', { name: 'Plugins' });

    expect(plugins.textContent).toContain(`${text} Changes you propose go through a quick review before they go live.`);
    expect(window.fetch.mock.calls.map(([url, init]) => `${init?.method ?? 'GET'} ${new URL(url, 'http://localhost').pathname}`))
      .toEqual(['GET /api/me', 'GET /api/auth/list-accounts']);
  });

  it('marks the section that the address names', async () => {
    answerRoutes(memberRoutes());
    await renderPage({ entry: '/me/settings#your-data' });

    const nav = screen.getByRole('navigation', { name: 'Your account' });

    expect(within(nav).getByRole('link', { name: 'Your data' }).getAttribute('aria-current')).toBe('true');
  });

  it('sends a signed-out visitor to the sign-in page, which comes back here', async () => {
    answerRoutes({});
    await renderPage({ account: SIGNED_OUT });

    expect(screen.getByText('Sign in')).toBeDefined();
    expect(`${location.pathname}${location.search}`).toBe('/signin?next=%2Fme%2Fsettings');
  });

  it('offers to try again when the account cannot be read', async () => {
    answerRoutes({ 'GET /api/auth/list-accounts': jsonResponse({ body: [] }) });
    await renderPage();

    expect(screen.getByRole('alert').textContent).toBe('Could not load your account. Check your connection and try again.');

    window.fetch.mockRestore();
    answerRoutes(memberRoutes());
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flushAnswers();

    expect(screen.getByRole('textbox', { name: 'Display name' })).toBeDefined();
  });

  it('shows once why the last link failed', async () => {
    answerRoutes(memberRoutes());
    await renderPage({ entry: '/me/settings?error=email_does_not_match&from=github#sign-in-methods' });

    const methods = screen.getByRole('region', { name: 'Sign-in methods' });

    expect(within(methods).getByRole('alert').textContent).toContain('That account uses another email address.');
    expect(`${location.search}${location.hash}`).toBe('?from=github#sign-in-methods');
  });

  it('gives the method of the session to Sign-in methods, which signs in again with it', async () => {
    answerRoutes(memberRoutes({
      profile: { ...PROFILE, signInMethod: 'github' },
      more: {
        'POST /api/auth/unlink-account': jsonResponse({ status: 403, body: { message: 'Session is not fresh' } }),
        'POST /api/auth/sign-in/social': jsonResponse({ body: { url: 'https://github.com/login/oauth/authorize?x=1', redirect: true } })
      }
    }));
    await renderPage();

    const methods = screen.getByRole('region', { name: 'Sign-in methods' });
    fireEvent.click(within(methods).getByRole('button', { name: 'Disconnect GitHub' }));
    fireEvent.click(await within(methods).findByRole('button', { name: 'Sign in again' }));

    await waitFor(() => expect(leaveForProvider).toHaveBeenCalledWith('https://github.com/login/oauth/authorize?x=1'));
  });

  it('shows once why signing in again failed, focused on Sign-in methods', async () => {
    answerRoutes(memberRoutes());
    await renderPage({ entry: '/me/settings?again=1&error=EXPIRED_TOKEN#sign-in-methods' });

    const methods = screen.getByRole('region', { name: 'Sign-in methods' });

    expect(within(methods).getAllByRole('alert')[0].textContent).toBe('This sign-in link has expired or was already used. Try again.');
    expect(within(methods).getByRole('button', { name: 'Sign in again' })).toBeDefined();
    expect(document.activeElement).toBe(within(methods).getByRole('list'));
    expect(`${location.search}${location.hash}`).toBe('#sign-in-methods');
  });

  it('focuses Sign-in methods on the way back from signing in again', async () => {
    answerRoutes(memberRoutes());
    await renderPage({ entry: '/me/settings#sign-in-methods' });

    const methods = screen.getByRole('region', { name: 'Sign-in methods' });

    expect(document.activeElement).toBe(within(methods).getByRole('list'));
    expect(within(methods).queryByRole('button', { name: 'Sign in again' })).toBeNull();
  });

  it('shows the new name in the account menu once saved', async () => {
    answerRoutes(memberRoutes({
      more: { 'PATCH /api/me': jsonResponse({ body: { data: { ...PROFILE, name: 'Léa M.' } } }) }
    }));
    await renderPage();

    fireEvent.change(screen.getByRole('textbox', { name: 'Display name' }), { target: { value: 'Léa M.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await flushAnswers();

    const profile = screen.getByRole('region', { name: 'Profile' });
    expect(within(profile).getByRole('status').textContent).toBe('Saved');
    expect(selectAccount(store.getState()).member.name).toBe('Léa M.');
  });

  it('says goodbye once the account is deleted, signed out but kept on the page', async () => {
    answerRoutes(memberRoutes({
      more: {
        'GET /api/me/boards': jsonResponse({ body: { data: [] } }),
        'DELETE /api/me': jsonResponse({ body: { msg: 'account deleted' } })
      }
    }));
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Type DELETE to confirm' }), { target: { value: 'DELETE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
    await flushAnswers();

    const heading = screen.getByRole('heading', { level: 1, name: 'Your account is deleted' });
    expect(document.activeElement).toBe(heading);
    expect(location.pathname).toBe('/me/settings');
    expect(selectAccount(store.getState())).toEqual({ status: ACCOUNT_STATUS.SIGNED_OUT, member: null });
    expect(screen.queryByRole('navigation', { name: 'Your account' })).toBeNull();
  });

  it('keeps the account of the owner', async () => {
    answerRoutes(memberRoutes({ profile: { ...PROFILE, role: 'owner' } }));
    await renderPage({ account: { ...SIGNED_IN, member: { ...SIGNED_IN.member, role: 'owner' } } });

    const section = screen.getByRole('region', { name: 'Delete the account' });

    expect(within(section).queryByRole('button')).toBeNull();
    expect(section.textContent).toContain('The account of the owner cannot be deleted');
    expect(screen.queryByRole('region', { name: 'Plugins' })).toBeNull();
    expect(within(screen.getByRole('navigation', { name: 'Your account' })).queryByRole('link', { name: 'Plugins' })).toBeNull();
  });
});
