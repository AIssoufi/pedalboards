// Dependencies
import {
  act, fireEvent, render, screen, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import {
  MemoryRouter, Route, Routes, useLocation
} from 'react-router';

// Redux
import setupStore from '../../redux/store';
import { selectBoard } from '../../redux/board/slice';

// Components
import MyBoards from '.';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';

// Utils
import { jsonResponse } from '../../test-utils/fetch';

const MEMBER = {
  name: 'Léa', hasDisplayName: true, email: 'lea@example.com', role: 'member'
};
const SIGNED_IN = { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER };
// A member signed in by link, who has not chosen a display name yet
const UNNAMED = { status: ACCOUNT_STATUS.SIGNED_IN, member: { ...MEMBER, name: 'lea', hasDisplayName: false } };
const SIGNED_OUT = { status: ACCOUNT_STATUS.SIGNED_OUT, member: null };
const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];
const RIG = {
  id: 'board-1',
  name: 'Funky wah rig',
  pedals: CHAIN,
  description: '',
  isPublic: true,
  slug: 'k7mq2x9pa4re',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-03T10:00:00.000Z'
};
const CRUNCH = {
  ...RIG, id: 'board-2', name: 'Crunch', pedals: [{ id: 'abgate', isOn: true }], isPublic: false, slug: 'p4re9xk7mq2a'
};
const PLUGINS = [{ _id: 'abgate', label: 'abGate', thumbnailUrl: '/abgate.png' }];

// Lets the answers of the requests started so far reach the page
const flushAnswers = () => act(async () => {});

/**
 * Answers each request by its method and path, as the API would.
 *
 * @param {Record<string, Object | Function>} routes - Answers by `METHOD /path`, or functions
 *   that build one from the request.
 */
const answerRoutes = (routes) => {
  vi.spyOn(window, 'fetch').mockImplementation(async (url, init) => {
    const { pathname } = new URL(url, 'http://localhost');
    const key = `${init?.method ?? 'GET'} ${pathname}`;
    const route = routes[key] ?? (pathname === '/api/plugins' ? jsonResponse({ body: { data: PLUGINS } }) : undefined);
    if (!route) throw new TypeError(`No answer for ${key}`);
    return typeof route === 'function' ? route(init) : route;
  });
};

/**
 * Lists the requests that changed something.
 *
 * @returns {string[]} Such as `DELETE /api/me/boards/board-1`.
 */
const sentChanges = () => window.fetch.mock.calls
  .filter(([, init]) => init?.method)
  .map(([url, init]) => `${init.method} ${url}`);

describe('MyBoards', () => {
  let location;
  let store;

  // Keeps the location shown for the assertions
  const LocationSpy = () => {
    location = useLocation();
    return null;
  };

  /**
   * Renders the page for a visitor, with a board in the browser.
   *
   * @param {Object} [params]
   * @param {Object} [params.account] - Session of the visitor, signed in by default.
   * @param {Object | null} [params.board] - Board kept by the browser.
   */
  const renderPage = async ({ account = SIGNED_IN, board = null } = {}) => {
    if (board) window.localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(board));
    store = setupStore({ preloadedState: { account } });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/me/boards']}>
          <LocationSpy />
          <Routes>
            <Route path="/me/boards" element={<MyBoards />} />
            <Route path="/board" element={<p>Builder</p>} />
            <Route path="/signin" element={<p>Sign in</p>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );
    await flushAnswers();
  };

  const getCard = name => screen.getByRole('heading', { level: 2, name }).closest('li');

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the pedalboards of the account on cards', async () => {
    answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }) });
    await renderPage();

    expect(document.title).toBe('My pedalboards - Pedalboards');
    expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
    expect(screen.getByRole('heading', { level: 1, name: 'My pedalboards' }).getAttribute('tabindex')).toBe('-1');
    expect(screen.getByText('2 boards, 1 public')).toBeDefined();
    const list = screen.getByRole('list', { name: 'My pedalboards' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(getCard('Funky wah rig')).getByRole('button', { name: 'Public' })).toBeDefined();
    expect(within(getCard('Crunch')).getByRole('button', { name: 'Private' })).toBeDefined();
    expect(getCard('Funky wah rig').querySelector('img').getAttribute('src')).toBe('/abgate.png');
  });

  it('shows a board that the owner hid with its reason, and counts it as not public', async () => {
    const hidden = { ...RIG, isHidden: true, hiddenReason: 'Its name insults another member.' };
    answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [hidden, CRUNCH] } }) });
    await renderPage();

    const card = getCard('Funky wah rig');

    expect(screen.getByText('2 boards, 0 public')).toBeDefined();
    expect(within(card).getByText('Hidden by the owner')).toBeDefined();
    expect(within(card).queryByRole('button', { name: 'Public' })).toBeNull();
    expect(card.textContent).toContain('Reason: Its name insults another member.');
    expect(within(card).getByRole('link', { name: 'contact@issoufi.fr' })).toBeDefined();
  });

  it('shows the empty state without a pedalboard', async () => {
    answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [] } }) });
    await renderPage();

    expect(screen.getByText('Saved boards appear here.')).toBeDefined();
    expect(screen.getByRole('heading', { level: 2, name: 'No pedalboard yet' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Build my first board' }).getAttribute('href')).toBe('/board');
  });

  it('tells a failed read, and reads again', async () => {
    let isUp = false;
    answerRoutes({
      'GET /api/me/boards': () => (isUp ? jsonResponse({ body: { data: [RIG] } }) : jsonResponse({ body: { msg: 'down' }, status: 503 }))
    });
    await renderPage();

    expect(screen.getByText(/^Could not load your pedalboards/).getAttribute('role')).toBe('alert');
    isUp = true;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flushAnswers();

    expect(getCard('Funky wah rig')).toBeDefined();
  });

  it('sends a signed-out visitor to the sign-in page, which comes back here', async () => {
    answerRoutes({});
    await renderPage({ account: SIGNED_OUT });

    expect(location.pathname).toBe('/signin');
    expect(location.search).toBe('?next=%2Fme%2Fboards');
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it('reads the session first when it is unknown', async () => {
    answerRoutes({
      'GET /api/auth/get-session': jsonResponse({ body: { user: { ...MEMBER, status: 'active' }, session: {} } }),
      'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }),
      'GET /api/me/favourites': jsonResponse({ body: { data: [] } })
    });
    await renderPage({ account: { status: ACCOUNT_STATUS.UNKNOWN, member: null } });
    await flushAnswers();

    expect(getCard('Funky wah rig')).toBeDefined();
  });

  it('makes a pedalboard private, in its place, and says so', async () => {
    answerRoutes({
      'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
      'PATCH /api/me/boards/board-1': jsonResponse({ body: { data: { ...RIG, isPublic: false, updatedAt: '2026-12-05T10:00:00.000Z' } } })
    });
    await renderPage();

    fireEvent.click(within(getCard('Funky wah rig')).getByRole('button', { name: 'Public' }));
    await flushAnswers();

    expect(within(getCard('Funky wah rig')).getByRole('button', { name: 'Private' })).toBeDefined();
    expect(screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent)).toEqual(['Funky wah rig', 'Crunch']);
    expect(screen.getByRole('status').textContent).toBe('Funky wah rig is now private.');
    expect(screen.getByText('2 boards, 0 public')).toBeDefined();
  });

  it('makes a pedalboard public in one click for a member with a name', async () => {
    answerRoutes({
      'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
      'PATCH /api/me/boards/board-2': jsonResponse({ body: { data: { ...CRUNCH, isPublic: true } } })
    });
    await renderPage();

    fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Private' }));
    await flushAnswers();

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(within(getCard('Crunch')).getByRole('button', { name: 'Public' })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Crunch is now public.');
  });

  describe('signing a public board, for a member without a name', () => {
    it('asks first, focusing the name, and keeps the board private on "Cancel"', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }) });
      await renderPage({ account: UNNAMED });
      const pill = within(getCard('Crunch')).getByRole('button', { name: 'Private' });
      pill.focus();

      fireEvent.click(pill);
      const dialog = screen.getByRole('alertdialog', { name: 'Sign your public board?' });

      expect(dialog.textContent).toContain('Without a name, the board shows no author.');
      expect(document.activeElement).toBe(within(dialog).getByRole('textbox', { name: 'Display name' }));

      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(document.activeElement).toBe(pill);
      expect(within(getCard('Crunch')).getByRole('button', { name: 'Private' })).toBeDefined();
      expect(sentChanges()).toEqual([]);
    });

    it('saves the typed name, which the account menu shows, then makes the board public', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
        'PATCH /api/me': jsonResponse({ body: { data: { name: 'Léa M.' } } }),
        'PATCH /api/me/boards/board-2': jsonResponse({ body: { data: { ...CRUNCH, isPublic: true } } })
      });
      await renderPage({ account: UNNAMED });

      fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Private' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Display name' }), { target: { value: ' Léa M. ' } });
      fireEvent.click(screen.getByRole('button', { name: 'Make it public' }));
      await flushAnswers();

      expect(sentChanges()).toEqual(['PATCH /api/me', 'PATCH /api/me/boards/board-2']);
      expect(JSON.parse(window.fetch.mock.calls.find(([url]) => url === '/api/me')[1].body)).toEqual({ name: 'Léa M.' });
      expect(store.getState().account.member).toEqual({ ...MEMBER, name: 'Léa M.', hasDisplayName: true });
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(within(getCard('Crunch')).getByRole('button', { name: 'Public' })).toBeDefined();
      expect(screen.getByRole('status').textContent).toBe('Crunch is now public.');
    });

    it('makes the board public without a name, on Enter in the field', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
        'PATCH /api/me/boards/board-2': jsonResponse({ body: { data: { ...CRUNCH, isPublic: true } } })
      });
      await renderPage({ account: UNNAMED });

      fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Private' }));
      fireEvent.submit(screen.getByRole('textbox', { name: 'Display name' }).closest('form'));
      await flushAnswers();

      expect(sentChanges()).toEqual(['PATCH /api/me/boards/board-2']);
      expect(store.getState().account.member.hasDisplayName).toBe(false);
      expect(within(getCard('Crunch')).getByRole('button', { name: 'Public' })).toBeDefined();
    });

    it('keeps the window open with the reason of a refused name, and the board private', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
        'PATCH /api/me': jsonResponse({ body: { msg: 'invalid name' }, status: 400 })
      });
      await renderPage({ account: UNNAMED });

      fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Private' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Display name' }), { target: { value: 'Léa' } });
      fireEvent.click(screen.getByRole('button', { name: 'Make it public' }));
      await flushAnswers();

      const dialog = screen.getByRole('alertdialog');
      expect(within(dialog).getByRole('alert').textContent).toMatch(/^This name cannot be used/);
      expect(sentChanges()).toEqual(['PATCH /api/me']);
      expect(within(getCard('Crunch')).getByRole('button', { name: 'Private' })).toBeDefined();
    });

    it('makes a public board private in one click', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }),
        'PATCH /api/me/boards/board-1': jsonResponse({ body: { data: { ...RIG, isPublic: false } } })
      });
      await renderPage({ account: UNNAMED });

      fireEvent.click(screen.getByRole('button', { name: 'Public' }));
      await flushAnswers();

      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.getByRole('button', { name: 'Private' })).toBeDefined();
    });
  });

  it('reads out a failed change of visibility', async () => {
    answerRoutes({
      'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }),
      'PATCH /api/me/boards/board-1': jsonResponse({ body: { msg: 'down' }, status: 503 })
    });
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Public' }));
    await flushAnswers();

    expect(screen.getByRole('alert').textContent).toMatch(/^Could not change the visibility/);
    expect(screen.getByRole('button', { name: 'Public' })).toBeDefined();
  });

  describe('deleting', () => {
    it('asks first, warning that the public page goes too, then gives the focus to the next card', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }),
        'DELETE /api/me/boards/board-1': jsonResponse({ body: { msg: 'pedalboard deleted' } })
      });
      await renderPage();

      const deleteButton = screen.getByRole('button', { name: 'Delete Funky wah rig' });
      deleteButton.focus();
      fireEvent.click(deleteButton);
      const dialog = screen.getByRole('alertdialog', { name: 'Delete Funky wah rig?' });
      expect(within(dialog).getByText(/^Its public page goes too/)).toBeDefined();
      expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Keep it' }));

      fireEvent.click(within(dialog).getByRole('button', { name: 'Delete board' }));
      await flushAnswers();

      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.queryByRole('heading', { level: 2, name: 'Funky wah rig' })).toBeNull();
      expect(screen.getByRole('status').textContent).toBe('Funky wah rig was deleted.');
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete Crunch' }));
      expect(sentChanges()).toEqual(['DELETE /api/me/boards/board-1']);
    });

    it('warns of nothing more for a private board, and keeps it on "Keep it"', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [CRUNCH] } }) });
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Delete Crunch' }));
      const dialog = screen.getByRole('alertdialog', { name: 'Delete Crunch?' });
      expect(within(dialog).getByText('This cannot be undone.')).toBeDefined();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Keep it' }));

      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(getCard('Crunch')).toBeDefined();
      expect(sentChanges()).toEqual([]);
    });

    it('warns of no public page for a board that the owner hid', async () => {
      const hidden = { ...RIG, isHidden: true, hiddenReason: 'Spam.' };
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [hidden] } }) });
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Delete Funky wah rig' }));

      expect(within(screen.getByRole('alertdialog')).getByText('This cannot be undone.')).toBeDefined();
    });

    it('gives the focus to the new board button once the last board is gone', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [CRUNCH] } }),
        'DELETE /api/me/boards/board-2': jsonResponse({ body: { msg: 'pedalboard deleted' } })
      });
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Delete Crunch' }));
      fireEvent.click(screen.getByRole('button', { name: 'Delete board' }));
      await flushAnswers();

      expect(screen.getByRole('heading', { level: 2, name: 'No pedalboard yet' })).toBeDefined();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'New pedalboard' }));
    });

    it('keeps the dialog open with the error of a failed deletion', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [CRUNCH] } }),
        'DELETE /api/me/boards/board-2': jsonResponse({ body: { msg: 'down' }, status: 503 })
      });
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Delete Crunch' }));
      fireEvent.click(screen.getByRole('button', { name: 'Delete board' }));
      await flushAnswers();

      const dialog = screen.getByRole('alertdialog');
      expect(within(dialog).getByRole('alert').textContent).toMatch(/^Could not delete it/);
      expect(getCard('Crunch')).toBeDefined();
    });
  });

  describe('opening', () => {
    it('opens a pedalboard in the builder, linked to the account', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }) });
      await renderPage();

      fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Open' }));

      expect(location.pathname).toBe('/board');
      expect(selectBoard(store.getState())).toEqual({ name: 'Crunch', pedals: CRUNCH.pedals, accountId: 'board-2' });
    });

    it('starts a new pedalboard', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }) });
      await renderPage({ board: { name: 'Funky wah rig', pedals: CHAIN, accountId: 'board-1' } });

      fireEvent.click(screen.getByRole('button', { name: 'New pedalboard' }));

      expect(location.pathname).toBe('/board');
      expect(selectBoard(store.getState())).toEqual({ name: 'My pedalboard', pedals: [], accountId: null });
    });

    it('asks before it replaces changes that the account lacks', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }) });
      await renderPage({ board: { name: 'Funky wah rig', pedals: [CHAIN[0]], accountId: 'board-1' } });

      fireEvent.click(within(getCard('Crunch')).getByRole('button', { name: 'Open' }));
      const dialog = screen.getByRole('alertdialog', { name: 'Replace the board you are editing?' });
      expect(within(dialog).getByText(/^Funky wah rig has changes that are not in your account/)).toBeDefined();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(location.pathname).toBe('/me/boards');
      expect(selectBoard(store.getState()).accountId).toBe('board-1');

      fireEvent.click(screen.getByRole('button', { name: 'New pedalboard' }));
      fireEvent.click(screen.getByRole('button', { name: 'Replace it' }));

      expect(location.pathname).toBe('/board');
      expect(selectBoard(store.getState()).pedals).toEqual([]);
    });
  });

  describe('the board of the browser', () => {
    const PRACTICE = { name: 'Practice', pedals: CHAIN, accountId: null };

    it('is offered to the account, then linked to its copy', async () => {
      const added = { ...RIG, id: 'board-3', name: 'Practice', isPublic: false };
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }),
        'POST /api/me/boards/import': jsonResponse({ body: { data: { added: 1, boards: [added, RIG] } } })
      });
      await renderPage({ board: PRACTICE });

      const banner = screen.getByRole('region', { name: '1 pedalboard was saved in this browser before you signed in' });
      fireEvent.click(within(banner).getByRole('button', { name: 'Add it' }));
      await flushAnswers();

      expect(screen.queryByRole('region')).toBeNull();
      expect(getCard('Practice')).toBeDefined();
      expect(selectBoard(store.getState()).accountId).toBe('board-3');
      expect(screen.getByRole('status').textContent).toBe('Practice is now in your account.');
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
      expect(JSON.parse(window.fetch.mock.calls.find(([url]) => url === '/api/me/boards/import')[1].body))
        .toEqual({ boards: [{ name: 'Practice', pedals: CHAIN }] });
    });

    it('waits on "Not now"', async () => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }) });
      await renderPage({ board: PRACTICE });

      fireEvent.click(screen.getByRole('button', { name: 'Not now' }));

      expect(screen.queryByRole('region')).toBeNull();
      expect(selectBoard(store.getState()).accountId).toBeNull();
      expect(sentChanges()).toEqual([]);
    });

    it('reads out a full account', async () => {
      answerRoutes({
        'GET /api/me/boards': jsonResponse({ body: { data: [RIG] } }),
        'POST /api/me/boards/import': jsonResponse({ body: { msg: 'full' }, status: 409 })
      });
      await renderPage({ board: PRACTICE });

      fireEvent.click(screen.getByRole('button', { name: 'Add it' }));
      await flushAnswers();

      expect(within(screen.getByRole('region')).getByRole('alert').textContent).toMatch(/^Your account holds 100 pedalboards/);
    });

    it.each([
      ['linked to the account', { ...PRACTICE, accountId: 'board-1' }],
      ['without a pedal', { ...PRACTICE, pedals: [] }],
      ['that the account holds as it is', { name: 'Crunch', pedals: CRUNCH.pedals, accountId: null }]
    ])('is not offered when %s', async (label, board) => {
      answerRoutes({ 'GET /api/me/boards': jsonResponse({ body: { data: [RIG, CRUNCH] } }) });
      await renderPage({ board });

      expect(screen.queryByRole('region')).toBeNull();
    });
  });
});
