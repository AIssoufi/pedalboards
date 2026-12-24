// Dependencies
import {
  act, fireEvent, render, screen, waitFor, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import {
  MemoryRouter, Route, Routes, useLocation, useNavigate
} from 'react-router';

// Redux
import setupStore from '../../redux/store';

// Components
import PublicBoard from '.';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import { ERROR_TEXT, INSTALL_LIST_TITLE } from '../../components/install-list/constants';
import { MISSING_TITLE } from '../../components/install-list/install-line/constants';
import { RETRY_TEXT } from '../../components/load-error/constants';
import {
  CHAIN_LABEL,
  LOAD_ERROR_TEXT as PEDALS_ERROR_TEXT,
  LOADING_TEXT as PEDALS_LOADING_TEXT,
  PEDALS_LABEL
} from '../../components/signal-chain/constants';
import { TITLE_TEXT as NOT_FOUND_TITLE } from '../not-found/constants';
import {
  EMPTY_CHAIN_TEXT, LINK_FAILED_TEXT, LOAD_ERROR_TEXT, LOADING_TEXT
} from './constants';

// Utils
import { jsonResponse } from '../../test-utils/fetch';
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';
import { holdPluginRequests } from '../../test-utils/plugin-requests';

const MEMBER = {
  id: 'member-1', email: 'sam@example.com', name: 'Sam', role: 'member'
};
const SIGNED_IN = { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER };
const SIGNED_OUT = { status: ACCOUNT_STATUS.SIGNED_OUT, member: null };
const OWNER = {
  status: ACCOUNT_STATUS.SIGNED_IN,
  member: {
    name: 'Issoufi ADAM', hasDisplayName: true, email: 'owner@example.com', role: 'owner'
  }
};
const REASON = 'Its name insults another member.';
const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }];
const RIG = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  description: 'A gate to keep the noise down,\nthen the distortion for the solos.',
  pedals: CHAIN,
  updatedAt: '2026-12-03T10:00:00.000Z',
  author: { name: 'Léa Martin' },
  otherBoards: [{ slug: 'p3xq8m2ka7rt', name: 'Phase lead', pedalCount: 2 }]
};
const PHASE_LEAD = {
  ...RIG, slug: 'p3xq8m2ka7rt', name: 'Phase lead', description: '', otherBoards: [{ slug: 'k7mq2x9pa4re', name: 'Funky wah rig', pedalCount: 2 }]
};
const PLUGINS = [
  { _id: 'abgate', label: 'abGate', brand: 'Antanas' },
  { _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack' }
];
const COPIED_BOARD = {
  id: 'board-9', name: 'Funky wah rig', pedals: CHAIN, description: '', isPublic: false, slug: 'm4ty7wq2zz8k'
};

// Lets the answers of the requests started so far reach the page
const flushAnswers = () => act(async () => {});

/**
 * Answers each request by its method and path, as the API would: the two boards and their
 * plugins by default.
 *
 * @param {Record<string, Object | Function>} [routes] - Other answers by `METHOD /path`, or
 *   functions that build one from the request.
 */
const answerRoutes = (routes = {}) => {
  const defaults = {
    'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { data: RIG } }),
    'GET /api/boards/p3xq8m2ka7rt': jsonResponse({ body: { data: PHASE_LEAD } }),
    'GET /api/plugins': jsonResponse({ body: { data: PLUGINS } })
  };
  vi.spyOn(window, 'fetch').mockImplementation(async (url, init) => {
    const { pathname } = new URL(url, 'http://localhost');
    const key = `${init?.method ?? 'GET'} ${pathname}`;
    const route = routes[key] ?? defaults[key];
    if (!route) throw new TypeError(`No answer for ${key}`);
    return typeof route === 'function' ? route(init) : route;
  });
};

/**
 * Lists the requests sent, by method and path.
 *
 * @returns {string[]} Such as `POST /api/me/boards`.
 */
const sentRequests = () => window.fetch.mock.calls
  .map(([url, init]) => `${init?.method ?? 'GET'} ${new URL(url, 'http://localhost').pathname}`);

/**
 * Gives the page a clipboard, which jsdom has not.
 *
 * @param {(text: string) => Promise<void>} writeText - Copy of the clipboard.
 */
const stubClipboard = (writeText) => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
};

describe('PublicBoard', () => {
  let location;
  let navigate;
  let store;

  // Keeps the location shown for the assertions, and the navigation for a test that changes it
  const LocationSpy = () => {
    location = useLocation();
    navigate = useNavigate();
    return null;
  };

  /**
   * Renders the page of a board for a visitor.
   *
   * @param {Object} [params]
   * @param {Object} [params.account] - Session of the visitor, signed out by default.
   * @param {string} [params.path] - Path of the page.
   */
  const renderPage = async ({ account = SIGNED_OUT, path = '/b/k7mq2x9pa4re' } = {}) => {
    store = setupStore({ preloadedState: { account } });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <LocationSpy />
          <Routes>
            <Route path="/b/:slug" element={<PublicBoard />} />
            <Route path="/plugin/:id" element={<p>Plugin</p>} />
            <Route path="/me/boards" element={<p>My pedalboards</p>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );
    await flushAnswers();
  };

  const getChain = () => screen.getByRole('list', { name: PEDALS_LABEL });
  const getChainRegion = () => screen.getByRole('region', { name: CHAIN_LABEL });
  const countPlaces = () => getChainRegion().querySelectorAll('.chain-slot-placeholder').length;
  // The region of the page, the first status of the document, before those of the board and of
  // the toast
  const getStatusRegion = () => screen.queryAllByRole('status')[0];
  const toastText = () => document.querySelector('.board-toast-text')?.textContent ?? '';

  afterEach(() => {
    delete navigator.clipboard;
    vi.restoreAllMocks();
  });

  describe('a public board', () => {
    it('shows its name, its author, its chain read only and its description', async () => {
      answerRoutes();
      await renderPage();

      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Funky wah rig');
      expect(screen.getByRole('heading', { level: 1 }).getAttribute('tabindex')).toBe('-1');
      expect(document.querySelector('.board-author-text').textContent).toMatch(/^by Léa Martin, 2 pedals, updated /);
      expect(document.querySelector('.board-author-avatar').textContent).toBe('LM');
      expect(within(getChain()).getAllByRole('link').map(link => link.getAttribute('href')))
        .toEqual(['/plugin/abgate', '/plugin/rkr-distortion']);
      expect(within(getChain()).queryByRole('button')).toBeNull();
      expect(screen.getByRole('region', { name: 'About this board' }).textContent).toContain('then the distortion');
      expect(screen.getByText('Shared pedalboard', { selector: '.public-board-eyebrow' })).toBeDefined();
    });

    it('names the page in the tab, and gives its canonical address', async () => {
      answerRoutes();
      await renderPage();

      expect(document.title).toBe('Funky wah rig - Pedalboards');
      expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://pedalboards.issoufi.fr/b/k7mq2x9pa4re');
    });

    it('leads from the breadcrumb back to the catalogue', async () => {
      answerRoutes();
      await renderPage();

      const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
      expect(within(trail).getByRole('link', { name: 'Catalogue' }).getAttribute('href')).toBe('/plugins');
      expect(within(trail).getByText('Shared pedalboard').getAttribute('aria-current')).toBe('page');
    });

    it('opens the page of a plugin from its pedal', async () => {
      answerRoutes();
      await renderPage();

      fireEvent.click(within(getChain()).getByRole('link', { name: 'abGate' }));

      expect(location.pathname).toBe('/plugin/abgate');
    });

    it('opens another board of the author, which it reads', async () => {
      answerRoutes();
      await renderPage();

      const panel = screen.getByRole('complementary', { name: 'Other boards by Léa' });
      fireEvent.click(within(panel).getByRole('link', { name: 'Phase lead' }));
      await flushAnswers();

      expect(location.pathname).toBe('/b/p3xq8m2ka7rt');
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Phase lead');
      expect(screen.queryByRole('region', { name: 'About this board' })).toBeNull();
    });

    it('names no author without a display name, and never their address', async () => {
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { data: { ...RIG, author: { name: '' }, description: '  ' } } })
      });
      await renderPage();

      expect(document.querySelector('.board-author-text').textContent).toMatch(/^2 pedals, updated /);
      expect(document.querySelector('.board-author-avatar')).toBeNull();
      expect(screen.getByRole('complementary', { name: 'Other boards by this member' })).toBeDefined();
      expect(screen.queryByRole('region', { name: 'About this board' })).toBeNull();
    });

    it('says when the board has no pedal', async () => {
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { data: { ...RIG, pedals: [], otherBoards: [] } } })
      });
      await renderPage();

      expect(screen.getByText('This pedalboard has no pedal.')).toBeDefined();
      expect(screen.queryByRole('complementary')).toBeNull();
    });

    it('counts the pedals that the catalogue no longer holds', async () => {
      answerRoutes({ 'GET /api/plugins': jsonResponse({ body: { data: [PLUGINS[0]] } }) });
      await renderPage();

      expect(within(getChain()).getAllByRole('link')).toHaveLength(1);
      expect(screen.getByText('1 pedal of this board is not in the catalogue.')).toBeDefined();
    });

    it('holds the places of its pedals while they load, which its status region reads', async () => {
      answerRoutes();
      const requests = holdPluginRequests(PLUGINS);
      await renderPage();

      expect(countPlaces()).toBe(2);
      expect(within(getChainRegion()).queryByText(EMPTY_CHAIN_TEXT)).toBeNull();
      expect(getChainRegion().querySelector('.chain-slot-placeholder-actions')).toBeNull();
      await waitFor(() => expect(getStatusRegion().textContent).toBe(PEDALS_LOADING_TEXT));

      await requests[0].answer();

      expect(countPlaces()).toBe(0);
      expect(within(getChain()).getAllByRole('link')).toHaveLength(2);
      expect(getStatusRegion().textContent).toBe('');
    });

    it('says when its pedals could not be read, then reads them again on demand', async () => {
      answerRoutes();
      const requests = holdPluginRequests(PLUGINS);
      await renderPage();
      await requests[0].fail();

      const clickRetry = () => fireEvent.click(within(getChainRegion()).getByRole('button', { name: RETRY_TEXT }));
      expect(screen.getByText(PEDALS_ERROR_TEXT).getAttribute('role')).toBe('alert');
      expect(within(getChainRegion()).queryByText(EMPTY_CHAIN_TEXT)).toBeNull();
      expect(countPlaces()).toBe(0);

      clickRetry();

      expect(screen.queryByText(PEDALS_ERROR_TEXT)).toBeNull();
      expect(countPlaces()).toBe(2);
      expect(document.activeElement).toBe(getChainRegion());
      await waitFor(() => expect(getStatusRegion().textContent).toBe(PEDALS_LOADING_TEXT));

      await requests[1].fail();

      expect(screen.getAllByText(PEDALS_ERROR_TEXT)).toHaveLength(1);
      expect(getStatusRegion().textContent).toBe('');

      clickRetry();
      await requests[2].answer();

      expect(screen.queryByText(PEDALS_ERROR_TEXT)).toBeNull();
      expect(within(getChain()).getAllByRole('link')).toHaveLength(2);
    });
  });

  describe('what to install', () => {
    const queryInstallList = () => screen.queryByRole('region', { name: INSTALL_LIST_TITLE });
    const getInstallNames = () => [...queryInstallList().querySelectorAll('.install-line-name')]
      .map(name => name.textContent);

    it('lists the plugins of the chain, bypassed ones included, before the description', async () => {
      answerRoutes();
      await renderPage();

      expect(getInstallNames()).toEqual(['abGate', 'Distortion']);
      const about = screen.getByRole('region', { name: 'About this board' });
      expect(queryInstallList().compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('says which pedal is not in the catalogue, at its place', async () => {
      answerRoutes({ 'GET /api/plugins': jsonResponse({ body: { data: [PLUGINS[1]] } }) });
      await renderPage();

      expect(getInstallNames()).toEqual([MISSING_TITLE, 'Distortion']);
    });

    it('shows nothing for a board without a pedal', async () => {
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { data: { ...RIG, pedals: [] } } })
      });
      await renderPage();

      expect(queryInstallList()).toBeNull();
    });

    it('shows no list when the pedals could not be read', async () => {
      answerRoutes({ 'GET /api/plugins': jsonResponse({ body: { msg: 'down' }, status: 503 }) });
      await renderPage();

      expect(within(queryInstallList()).getByText(ERROR_TEXT)).toBeDefined();
      expect(within(queryInstallList()).queryByRole('list')).toBeNull();
    });
  });

  describe('the report link', () => {
    const REPORT_HREF_START = 'mailto:contact@issoufi.fr?subject=';

    /**
     * Reads the fields of the report link.
     *
     * @returns {{ subject: string | null, body: string | null }} Its subject and body.
     */
    const readReport = () => {
      const href = screen.getByRole('link', { name: 'Report this board' }).getAttribute('href');
      expect(href.startsWith(REPORT_HREF_START)).toBe(true);
      const params = new URLSearchParams(href.split('?')[1]);
      return { subject: params.get('subject'), body: params.get('body') };
    };

    it.each([['a signed-out visitor', SIGNED_OUT], ['a signed-in member', SIGNED_IN]])('lets %s report the board under its description', async (description, account) => {
      answerRoutes();
      await renderPage({ account });

      const about = screen.getByRole('heading', { level: 2, name: 'About this board' }).closest('section');
      const link = screen.getByRole('link', { name: 'Report this board' });

      expect(about.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(readReport()).toEqual({
        subject: 'Report: Funky wah rig',
        body: 'https://pedalboards.issoufi.fr/b/k7mq2x9pa4re\r\nWhy should it be removed?'
      });
    });

    it('keeps the link under the chain of a board without a description, and the whole name', async () => {
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { data: { ...RIG, name: 'Wah & fuzz? #2', description: '' } } }) });
      await renderPage();

      expect(screen.queryByRole('heading', { level: 2, name: 'About this board' })).toBeNull();
      expect(getChain().compareDocumentPosition(screen.getByRole('link', { name: 'Report this board' })) & Node.DOCUMENT_POSITION_FOLLOWING)
        .toBeTruthy();
      expect(readReport().subject).toBe('Report: Wah & fuzz? #2');
    });
  });

  describe('a board that cannot be shown', () => {
    it('shows the missing page for a private, deleted or unknown board', async () => {
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'not found' }, status: 404 }) });
      await renderPage();

      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(NOT_FOUND_TITLE);
      expect(screen.queryByText('Funky wah rig')).toBeNull();
    });

    it('shows a loading text and a stand-in heading while the board is read', async () => {
      vi.spyOn(window, 'fetch').mockReturnValue(new Promise(() => {}));
      await renderPage();

      const loading = document.querySelector('.public-board-loading');
      expect(loading.textContent).toBe(LOADING_TEXT);
      // The status region of the page reads the waiting, not the text shown
      expect(loading.getAttribute('role')).toBeNull();
      expect(screen.getByRole('heading', { level: 1 }).className).toBe('visually-hidden');
      expect(document.title).toBe('Shared pedalboard - Pedalboards');
    });

    it('reads the board again after a failure', async () => {
      let isDown = true;
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': () => (isDown
          ? jsonResponse({ body: { msg: 'down' }, status: 503 })
          : jsonResponse({ body: { data: RIG } }))
      });
      await renderPage();

      expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

      isDown = false;
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      await flushAnswers();

      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Funky wah rig');
    });
  });

  describe('the link of the page', () => {
    it('copies the address of the page, then says so', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      stubClipboard(writeText);
      answerRoutes();
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Copy the link' }));
      await flushAnswers();

      expect(writeText).toHaveBeenCalledWith('https://pedalboards.issoufi.fr/b/k7mq2x9pa4re');
      expect(screen.getByRole('button', { name: 'Link copied' })).toBeDefined();
      expect(screen.getByText('The link of the board is copied.').getAttribute('role')).toBe('status');
    });

    it.each([
      ['refuses the copy', () => stubClipboard(vi.fn().mockRejectedValue(new Error('Denied')))],
      ['has no clipboard', () => {}]
    ])('asks to copy the address by hand when the browser %s', async (_, setUp) => {
      setUp();
      answerRoutes();
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Copy the link' }));
      await flushAnswers();

      expect(screen.getByText(LINK_FAILED_TEXT).getAttribute('role')).toBe('alert');
      expect(screen.getByRole('button', { name: 'Copy the link' })).toBeDefined();
    });

    it('copies the link of each board anew', async () => {
      stubClipboard(vi.fn().mockResolvedValue(undefined));
      answerRoutes();
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Copy the link' }));
      await flushAnswers();
      fireEvent.click(screen.getByRole('link', { name: 'Phase lead' }));
      await flushAnswers();

      expect(screen.getByRole('button', { name: 'Copy the link' })).toBeDefined();
    });
  });

  describe('a copy to the account', () => {
    it('asks a signed-out visitor to sign in, then come back to the board', async () => {
      answerRoutes();
      await renderPage({ account: SIGNED_OUT });

      expect(screen.getByRole('link', { name: 'Sign in to copy it' }).getAttribute('href')).toBe('/signin?next=%2Fb%2Fk7mq2x9pa4re');
      expect(screen.queryByRole('button', { name: 'Copy to my pedalboards' })).toBeNull();
    });

    it('reads the session of a visitor not asked yet', async () => {
      answerRoutes({ 'GET /api/auth/get-session': jsonResponse({ body: null }) });
      await renderPage({ account: { status: ACCOUNT_STATUS.UNKNOWN, member: null } });

      expect(sentRequests()).toContain('GET /api/auth/get-session');
      expect(screen.getByRole('link', { name: 'Sign in to copy it' })).toBeDefined();
    });

    it('copies the board of a signed-in member, then links their pedalboards', async () => {
      answerRoutes({ 'POST /api/me/boards': jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }) });
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));

      expect(screen.getByRole('button', { name: 'Copying…' })).toBeDefined();
      await flushAnswers();
      expect(JSON.parse(window.fetch.mock.calls.find(([, init]) => init?.method === 'POST')[1].body))
        .toEqual({ name: 'Funky wah rig', pedals: CHAIN });
      expect(screen.getByRole('button', { name: 'Copied' }).getAttribute('aria-disabled')).toBe('true');
      expect(toastText()).toBe('Funky wah rig is now in your pedalboards. Open');

      fireEvent.click(screen.getByRole('link', { name: 'Open' }));

      expect(location.pathname).toBe('/me/boards');
    });

    it('copies the board once', async () => {
      answerRoutes({ 'POST /api/me/boards': jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }) });
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));
      await flushAnswers();
      fireEvent.click(screen.getByRole('button', { name: 'Copied' }));
      await flushAnswers();

      expect(sentRequests().filter(request => request.startsWith('POST'))).toHaveLength(1);
    });

    it('offers to copy another board of the author after a copy', async () => {
      answerRoutes({ 'POST /api/me/boards': jsonResponse({ body: { data: COPIED_BOARD }, status: 201 }) });
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));
      await flushAnswers();
      fireEvent.click(screen.getByRole('link', { name: 'Phase lead' }));
      await flushAnswers();

      expect(screen.getByRole('button', { name: 'Copy to my pedalboards' })).toBeDefined();
    });

    it('says when the account of the member is full', async () => {
      answerRoutes({ 'POST /api/me/boards': jsonResponse({ body: { msg: 'full' }, status: 409 }) });
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));
      await flushAnswers();

      expect(document.querySelector('.board-toast-failed')).not.toBeNull();
      expect(toastText()).toBe('Your account holds 100 pedalboards: delete one to copy this one. My pedalboards');
      expect(screen.getByRole('button', { name: 'Copy to my pedalboards' })).toBeDefined();
    });

    it('asks a member whose session ended to sign in again', async () => {
      answerRoutes({
        'POST /api/me/boards': jsonResponse({ body: { msg: 'sign in' }, status: 401 }),
        'GET /api/auth/get-session': jsonResponse({ body: null })
      });
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));
      await flushAnswers();

      expect(toastText()).toBe('Your session has ended: sign in again to copy this board. Sign in');
      expect(within(document.querySelector('.board-toast')).getByRole('link', { name: 'Sign in' }).getAttribute('href'))
        .toBe('/signin?next=%2Fb%2Fk7mq2x9pa4re');
      expect(screen.getByRole('link', { name: 'Sign in to copy it' })).toBeDefined();
    });

    it('says when the account could not be reached', async () => {
      answerRoutes();
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));
      await flushAnswers();

      expect(toastText()).toBe('Could not copy to your account. Check your connection and try again.');
    });
  });

  describe('the owner', () => {
    // The board as the owner reads it: shown, hidden with the reason, or one of their own
    const OWNER_RIG = { ...RIG, isHidden: false, hiddenReason: '', isOwnBoard: false };
    const HIDDEN_RIG = { ...OWNER_RIG, isHidden: true, hiddenReason: REASON };

    /**
     * Gives the body of the change of the board sent to the API.
     *
     * @returns {unknown} The parsed body.
     */
    const sentHiding = () => {
      const [, init] = window.fetch.mock.calls.find(([url, request]) => request?.method === 'PATCH' && url.startsWith('/api/admin/boards/'));
      return JSON.parse(init.body);
    };

    it('reads the board on the route of the owner, and offers to hide it where others report it, without a banner', async () => {
      answerRoutes({ 'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: OWNER_RIG } }) });
      await renderPage({ account: OWNER });

      const about = screen.getByRole('heading', { level: 2, name: 'About this board' }).closest('section');
      const hideButton = screen.getByRole('button', { name: 'Hide this board' });

      expect(sentRequests()).toContain('GET /api/admin/boards/k7mq2x9pa4re');
      expect(sentRequests()).not.toContain('GET /api/boards/k7mq2x9pa4re');
      expect(about.compareDocumentPosition(hideButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.queryByRole('link', { name: 'Report this board' })).toBeNull();
      expect(screen.queryByRole('region', { name: 'Hidden board' })).toBeNull();
      expect(screen.queryByText('As the owner, you can hide this board from the public.')).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: 'Funky wah rig' })).toBeDefined();
      expect(document.activeElement).not.toBe(hideButton);
    });

    it('hides the board with a required reason, then shows the banner and gives it the focus', async () => {
      answerRoutes({
        'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: OWNER_RIG } }),
        'PATCH /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: HIDDEN_RIG } })
      });
      await renderPage({ account: OWNER });
      const hideButton = screen.getByRole('button', { name: 'Hide this board' });
      hideButton.focus();

      fireEvent.click(hideButton);
      const dialog = screen.getByRole('alertdialog', { name: 'Hide this board?' });
      const confirm = within(dialog).getByRole('button', { name: 'Hide this board' });

      expect(confirm.getAttribute('aria-disabled')).toBe('true');

      fireEvent.change(within(dialog).getByRole('textbox', { name: 'Reason, sent to the author' }), { target: { value: `  ${REASON} ` } });
      fireEvent.click(confirm);
      await flushAnswers();

      expect(sentHiding()).toEqual({ isHidden: true, reason: REASON });
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Hide this board' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Report this board' })).toBeNull();
      expect(screen.getByRole('region', { name: 'Hidden board' }).textContent).toContain(`Hidden from the public: ${REASON}`);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show it again' }));
      expect(screen.getAllByRole('status').map(region => region.textContent))
        .toContain('The board is hidden from the public. Its author gets an email with your reason.');
    });

    it('keeps the window open with the reason of a failure, and leaves the board shown', async () => {
      answerRoutes({
        'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: OWNER_RIG } }),
        'PATCH /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'down' }, status: 503 })
      });
      await renderPage({ account: OWNER });

      fireEvent.click(screen.getByRole('button', { name: 'Hide this board' }));
      fireEvent.change(screen.getByRole('textbox', { name: 'Reason, sent to the author' }), { target: { value: REASON } });
      fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Hide this board' }));
      await flushAnswers();

      expect(within(screen.getByRole('alertdialog')).getByRole('alert').textContent)
        .toBe('Could not hide the board. Check your connection and try again.');
      expect(screen.getByRole('textbox').value).toBe(REASON);

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.getByRole('button', { name: 'Hide this board' })).toBeDefined();
    });

    it('sees a hidden board that anyone else misses, and shows it again', async () => {
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'pedalboard not found' }, status: 404 }),
        'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: HIDDEN_RIG } }),
        'PATCH /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: OWNER_RIG } })
      });
      await renderPage({ account: OWNER });

      expect(screen.getByRole('region', { name: 'Hidden board' }).textContent).toContain(`Hidden from the public: ${REASON}`);

      fireEvent.click(screen.getByRole('button', { name: 'Show it again' }));
      await flushAnswers();

      expect(sentHiding()).toEqual({ isHidden: false });
      expect(screen.queryByRole('region', { name: 'Hidden board' })).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hide this board' }));
      expect(screen.getAllByRole('status').map(region => region.textContent)).toContain('The board is public again. Its author gets an email.');
    });

    it('reads out a failed showing, and keeps the banner', async () => {
      answerRoutes({
        'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: HIDDEN_RIG } }),
        'PATCH /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'pedalboard not found' }, status: 404 })
      });
      await renderPage({ account: OWNER });

      fireEvent.click(screen.getByRole('button', { name: 'Show it again' }));
      await flushAnswers();

      expect(within(screen.getByRole('region', { name: 'Hidden board' })).getByRole('alert').textContent)
        .toBe('This board is no longer public: its author made it private or deleted it.');
      expect(screen.getByRole('button', { name: 'Show it again' })).toBeDefined();
    });

    it('waits for the session before telling a missing board, which may be one that the owner hid', async () => {
      answerRoutes({
        'GET /api/auth/get-session': jsonResponse({ body: { user: { ...OWNER.member, status: 'active' }, session: {} } }),
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'pedalboard not found' }, status: 404 }),
        'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: HIDDEN_RIG } })
      });
      await renderPage({ account: { status: ACCOUNT_STATUS.UNKNOWN, member: null } });
      await flushAnswers();

      expect(screen.queryByRole('heading', { name: NOT_FOUND_TITLE })).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: 'Funky wah rig' })).toBeDefined();
      expect(screen.getByRole('button', { name: 'Show it again' })).toBeDefined();
    });

    it('offers nothing on a board of their own, which they make private instead', async () => {
      answerRoutes({ 'GET /api/admin/boards/k7mq2x9pa4re': jsonResponse({ body: { data: { ...OWNER_RIG, isOwnBoard: true } } }) });
      await renderPage({ account: OWNER });

      expect(screen.getByRole('heading', { level: 1, name: 'Funky wah rig' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Hide this board' })).toBeNull();
      expect(screen.getByRole('link', { name: 'Report this board' })).toBeDefined();
    });

    it('offers nothing to a member, who never reads the route of the owner', async () => {
      answerRoutes();
      await renderPage({ account: SIGNED_IN });

      expect(screen.queryByRole('button', { name: 'Hide this board' })).toBeNull();
      expect(screen.getByRole('link', { name: 'Report this board' })).toBeDefined();
      expect(sentRequests()).not.toContain('GET /api/admin/boards/k7mq2x9pa4re');
    });
  });

  describe('its status region', () => {
    // A route of answerRoutes that answers a board only when the test gives it
    const holdBoard = () => {
      const answers = [];
      return {
        route: () => new Promise((resolve) => {
          answers.push(resolve);
        }),
        give: board => answers.forEach(answer => answer(jsonResponse({ body: { data: board } })))
      };
    };

    it('is in the page, empty, when the request of the board starts', async () => {
      const regionTexts = [];
      vi.spyOn(window, 'fetch').mockImplementation(() => {
        regionTexts.push(getStatusRegion()?.textContent);
        return new Promise(() => {});
      });
      await renderPage();

      expect(regionTexts).toEqual(['']);
    });

    it('reads the waiting once settled, while the board is read', async () => {
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': holdBoard().route });
      await renderPage();

      await waitFor(() => expect(getStatusRegion().textContent).toBe(LOADING_TEXT));
    });

    it('reads nothing once the board has loaded, in the same region', async () => {
      const rig = holdBoard();
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': rig.route });
      await renderPage();
      const region = getStatusRegion();
      await waitFor(() => expect(region.textContent).toBe(LOADING_TEXT));

      await act(async () => rig.give(RIG));

      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Funky wah rig');
      expect(getStatusRegion()).toBe(region);
      expect(region.textContent).toBe('');
    });

    it('never reads a waiting that ends before it settles', async () => {
      answerRoutes();
      await renderPage();

      await waitPastLiveRegionSettling();

      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads nothing when the board fails to load, leaving the failure to the alert', async () => {
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'down' }, status: 503 }) });
      await renderPage();

      await waitPastLiveRegionSettling();

      expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);
      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads the waiting while a missing board waits for the session', async () => {
      answerRoutes({ 'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'not found' }, status: 404 }) });
      await renderPage({ account: { status: ACCOUNT_STATUS.LOADING, member: null } });

      await waitPastLiveRegionSettling();

      expect(screen.queryByRole('heading', { name: NOT_FOUND_TITLE })).toBeNull();
      expect(getStatusRegion().textContent).toBe(LOADING_TEXT);
    });

    it('reads the waiting again, in the same region, for another board of the author', async () => {
      const phaseLead = holdBoard();
      answerRoutes({ 'GET /api/boards/p3xq8m2ka7rt': phaseLead.route });
      await renderPage();
      await waitPastLiveRegionSettling();
      const region = getStatusRegion();
      expect(region.textContent).toBe('');

      const panel = screen.getByRole('complementary', { name: 'Other boards by Léa' });
      fireEvent.click(within(panel).getByRole('link', { name: 'Phase lead' }));

      expect(getStatusRegion()).toBe(region);
      expect(region.textContent).toBe(LOADING_TEXT);
      await act(async () => phaseLead.give(PHASE_LEAD));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Phase lead');
      expect(region.textContent).toBe('');
    });

    it('stays in the page beside the missing page, for the board of the next slug', async () => {
      const phaseLead = holdBoard();
      answerRoutes({
        'GET /api/boards/k7mq2x9pa4re': jsonResponse({ body: { msg: 'not found' }, status: 404 }),
        'GET /api/boards/p3xq8m2ka7rt': phaseLead.route
      });
      await renderPage();
      await waitPastLiveRegionSettling();
      const region = getStatusRegion();
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(NOT_FOUND_TITLE);
      expect(region.textContent).toBe('');

      act(() => navigate('/b/p3xq8m2ka7rt'));

      expect(getStatusRegion()).toBe(region);
      expect(region.textContent).toBe(LOADING_TEXT);
      await act(async () => phaseLead.give(PHASE_LEAD));
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Phase lead');
    });
  });
});
