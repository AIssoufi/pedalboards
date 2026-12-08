// Dependencies
import {
  act, fireEvent, render, screen
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Components
import SignIn from '.';

// Redux
import setupStore from '../../redux/store';

// Utils
import { jsonResponse } from '../../test-utils/fetch';
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';
import { leaveForAdmin } from '../../utils/sign-in-link';

vi.mock('../../utils/sign-in-link', async importOriginal => ({ ...await importOriginal(), leaveForAdmin: vi.fn() }));

const SIGNED_OUT = { status: 'signedOut', member: null };
const LEA = { name: 'Léa Martin', email: 'lea@example.com', role: 'member' };
// A page of the admin, which sends a member here to sign in, then takes them back
const ADMIN_PAGE = 'http://localhost:3002/plugins/abgate/edit';
const ADMIN_SIGN_IN_URL = `/signin?next=${encodeURIComponent(ADMIN_PAGE)}`;

/**
 * Renders the page in a router and a store, beside the page it may go back to.
 *
 * @param {Object} [params]
 * @param {string} [params.url] - Address the router starts at. @default '/signin?next=%2Fboard'
 * @param {Object} [params.account] - Session of the visitor, signed out by default.
 * @returns {import('react-router').DataRouter} The router, to read the page shown.
 */
const renderPage = ({ url = '/signin?next=%2Fboard', account = SIGNED_OUT } = {}) => {
  const router = createMemoryRouter([
    { path: '/signin', element: <SignIn /> },
    { path: '*', element: <p>Other page</p> }
  ], { initialEntries: [url] });
  const store = setupStore({ preloadedState: { account } });
  render(<Provider store={store}><RouterProvider router={router} /></Provider>);
  return router;
};

/**
 * Answers the fetches in turn.
 *
 * @param {...Object} answers - Parameters of `jsonResponse` for each answer.
 */
const answerFetches = (...answers) => {
  const spy = vi.spyOn(window, 'fetch');
  answers.forEach(answer => spy.mockResolvedValueOnce(jsonResponse(answer)));
};

const getEmailField = () => screen.getByRole('textbox', { name: 'Email' });

/**
 * Types an address and asks for a link.
 *
 * @param {string} email - Address to type.
 */
const requestLink = async (email) => {
  fireEvent.change(getEmailField(), { target: { value: email } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
  });
};

afterEach(() => {
  vi.restoreAllMocks();
  // A mock of vi.mock keeps its calls through restoreAllMocks
  leaveForAdmin.mockClear();
});

it('names the tab, and tells what an account gives beside the card', () => {
  renderPage();

  expect(document.title).toBe('Sign in - Pedalboards');
  const heading = screen.getByRole('heading', { level: 1 });
  expect(heading.textContent).toBe('Your boards, on every stage.');
  expect(heading.getAttribute('tabindex')).toBe('-1');
  expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual([
    'Find your pedalboards and favourites on all your devices.',
    'Share a board on its own page, others can copy it.',
    'Propose a plugin that is missing from the library.'
  ]);
  expect(screen.getByRole('heading', { level: 2, name: 'Sign in' })).toBeDefined();
  expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
});

it('reads the session of a visitor it does not know yet', async () => {
  answerFetches({ body: null });
  renderPage({ account: { status: 'unknown', member: null } });

  await act(async () => {});

  expect(window.fetch).toHaveBeenCalledWith('/api/auth/get-session', undefined);
  expect(getEmailField()).toBeDefined();
});

it.each([
  ['the page of its next parameter', '/signin?next=%2Fboard%3Fchain%3Dabgate', '/board?chain=abgate'],
  ['the catalogue without one', '/signin', '/plugins'],
  ['the catalogue rather than another site', '/signin?next=https%3A%2F%2Fother.site', '/plugins']
])('sends a visitor already signed in to %s', (description, url, expected) => {
  const router = renderPage({ url, account: { status: 'signedIn', member: LEA } });

  const { pathname, search } = router.state.location;
  expect(`${pathname}${search}`).toBe(expected);
  expect(screen.getByText('Other page')).toBeDefined();
});

it('sends a visitor already signed in back to the admin page that sent them', async () => {
  const router = renderPage({ url: ADMIN_SIGN_IN_URL, account: { status: 'signedIn', member: LEA } });

  expect(leaveForAdmin).toHaveBeenCalledWith(ADMIN_PAGE);
  expect(router.state.location.pathname).toBe('/signin');
  expect(screen.getByText('Opening the admin…').getAttribute('role')).toBeNull();
  // The region enters the page empty, even with the session already known, then reads the leaving
  const region = screen.getByRole('status');
  expect(region.textContent).toBe('');

  await waitPastLiveRegionSettling();

  expect(screen.getByRole('status')).toBe(region);
  expect(region.textContent).toBe('Opening the admin…');
});

it('reads the leaving for the admin in the region it kept from its arrival, once the session is read', async () => {
  let answerSession;
  vi.spyOn(window, 'fetch').mockReturnValueOnce(new Promise((resolve) => { answerSession = resolve; }));
  renderPage({ url: ADMIN_SIGN_IN_URL, account: { status: 'unknown', member: null } });

  const region = screen.getByRole('status');
  expect(region.textContent).toBe('');
  await waitPastLiveRegionSettling();
  expect(region.textContent).toBe('');
  expect(getEmailField()).toBeDefined();
  expect(leaveForAdmin).not.toHaveBeenCalled();

  await act(async () => answerSession(jsonResponse({ body: { user: { ...LEA, status: 'active' }, session: {} } })));

  expect(leaveForAdmin).toHaveBeenCalledWith(ADMIN_PAGE);
  expect(screen.getByRole('status')).toBe(region);
  expect(region.textContent).toBe('Opening the admin…');
  expect(screen.queryByRole('textbox', { name: 'Email' })).toBeNull();
});

it.each([
  ['a visitor signed out', SIGNED_OUT],
  ['a visitor whose session says nothing', { status: 'unknown', member: null }]
])('keeps its region silent for %s whom the admin sent', async (description, account) => {
  answerFetches({ body: null });
  renderPage({ url: ADMIN_SIGN_IN_URL, account });

  await waitPastLiveRegionSettling();

  expect(screen.getByRole('status').textContent).toBe('');
  expect(getEmailField()).toBeDefined();
  expect(leaveForAdmin).not.toHaveBeenCalled();
});

it('sends the link, then says where it went, and goes back to the form to change it', async () => {
  answerFetches({ body: { status: true } });
  renderPage();

  await requestLink('lea@example.com');

  const [url, init] = window.fetch.mock.calls[0];
  expect(url).toBe('/api/auth/sign-in/magic-link');
  expect(JSON.parse(init.body)).toEqual({
    email: 'lea@example.com', callbackURL: '/board', errorCallbackURL: '/signin?next=%2Fboard'
  });
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Check your inbox' }));
  expect(screen.getByText('lea@example.com')).toBeDefined();

  fireEvent.click(screen.getByRole('button', { name: 'Use another email' }));

  expect(getEmailField().value).toBe('lea@example.com');
  expect(document.activeElement).toBe(getEmailField());
});

it('sends the link again, once', async () => {
  answerFetches({ body: { status: true } }, { body: { status: true } });
  renderPage();
  await requestLink('lea@example.com');

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Send the link again' }));
  });

  expect(window.fetch).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('button', { name: 'Link sent again' }).getAttribute('aria-disabled')).toBe('true');
});

it('stays on the form, with a message, when the API refuses the link', async () => {
  answerFetches({ status: 429 });
  renderPage();

  await requestLink('lea@example.com');

  expect(screen.getByRole('alert').textContent).toBe('Too many sign-in links were asked. Wait a few minutes, then try again.');
  expect(getEmailField().value).toBe('lea@example.com');
});

it('sends nothing for an address that is not one', async () => {
  vi.spyOn(window, 'fetch');
  renderPage();

  await requestLink('lea.martin@');

  expect(window.fetch).not.toHaveBeenCalled();
  expect(screen.getByText('Enter a valid email address, like name@example.com.')).toBeDefined();
});

it.each([
  ['a link that expired', 'INVALID_TOKEN', 'This sign-in link has expired or was already used. Ask for a new one below.'],
  ['a sign-in that failed', 'access_denied', 'The sign-in did not go through. Try again, or choose another way below.'],
  [
    'a suspended account',
    'ACCOUNT_SUSPENDED',
    'This account is suspended. To know why or to ask for it back, write to contact@issoufi.fr.'
  ]
])('explains %s', (description, error, message) => {
  renderPage({ url: `/signin?next=%2Fboard&error=${error}` });

  expect(screen.getByRole('alert').textContent).toBe(message);
});

it('explains a provider that does not answer', async () => {
  answerFetches({ status: 503 });
  renderPage();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Continue with GitHub' }));
  });

  expect(screen.getByRole('alert').textContent).toBe('Signing in is not available right now. Try again later.');
});
