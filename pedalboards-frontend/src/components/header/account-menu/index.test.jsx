// Dependencies
import {
  act, fireEvent, render, screen
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';

// Components
import AccountMenu from '.';

// Redux
import setupStore from '../../../redux/store';

// Utils
import { jsonResponse } from '../../../test-utils/fetch';

const LEA = { name: 'Léa Martin', email: 'lea@example.com', role: 'member' };

/**
 * Renders the account part of the header in a router and a store.
 *
 * @param {Object} [params]
 * @param {Object} [params.account] - State of the session to start from, unknown when missing.
 * @param {string} [params.url] - Page shown. @default '/board?chain=abgate'
 * @param {import('.').AccountMenuProps} [params.props] - Props of the component.
 * @returns The store.
 */
const renderAccountMenu = ({ account, url = '/board?chain=abgate', props } = {}) => {
  const store = setupStore({ preloadedState: account ? { account } : undefined });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[url]}>
        <AccountMenu {...props} />
      </MemoryRouter>
    </Provider>
  );
  return store;
};

/**
 * Answers the fetches in turn with JSON bodies.
 *
 * @param {...*} bodies - Body of each answer.
 */
const answerFetches = (...bodies) => {
  const spy = vi.spyOn(window, 'fetch');
  bodies.forEach(body => spy.mockResolvedValueOnce(jsonResponse({ body })));
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('reads the session, then offers to sign in and come back to the page shown', async () => {
  answerFetches(null);
  renderAccountMenu();

  const link = await screen.findByRole('link', { name: 'Sign in' });

  expect(link.getAttribute('href')).toBe('/signin?next=%2Fboard%3Fchain%3Dabgate');
  expect(window.fetch).toHaveBeenCalledWith('/api/auth/get-session', undefined);
});

it('shows nothing while the session is read', () => {
  renderAccountMenu({ account: { status: 'loading', member: null } });

  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

it('offers to sign in when the API does not answer', async () => {
  renderAccountMenu();

  expect(await screen.findByRole('link', { name: 'Sign in' })).toBeDefined();
});

it('keeps the page to come back to on the sign-in page', () => {
  renderAccountMenu({ account: { status: 'signedOut', member: null }, url: '/signin?next=%2Fcompare' });

  expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/signin?next=%2Fcompare');
});

it('shows the menu of the member signed in, with the admin for the owner', async () => {
  answerFetches({ user: { ...LEA, role: 'owner' }, session: {} });
  renderAccountMenu({ props: { adminUrl: 'https://admin.example/plugins' } });

  fireEvent.click(await screen.findByRole('button', { name: 'Account menu of Léa Martin' }));

  expect(screen.getByRole('menuitem', { name: 'Admin' }).getAttribute('href')).toBe('https://admin.example/plugins');
});

it('signs out, then gives the focus to Sign in', async () => {
  answerFetches({ success: true });
  const store = renderAccountMenu({ account: { status: 'signedIn', member: LEA } });
  fireEvent.click(screen.getByRole('button', { name: 'Account menu of Léa Martin' }));

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
  });

  const link = screen.getByRole('link', { name: 'Sign in' });
  expect(document.activeElement).toBe(link);
  expect(store.getState().account).toEqual({ status: 'signedOut', member: null });
  expect(window.fetch.mock.lastCall[0]).toBe('/api/auth/sign-out');
});

it('keeps the menu open when the API cannot end the session', async () => {
  renderAccountMenu({ account: { status: 'signedIn', member: LEA } });
  fireEvent.click(screen.getByRole('button', { name: 'Account menu of Léa Martin' }));

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
  });

  expect(screen.getByRole('alert')).toBeDefined();
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
});
