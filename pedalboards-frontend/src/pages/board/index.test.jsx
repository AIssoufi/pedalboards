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

// Services
import { PedalboardService } from '../../services';

// Components
import BoardPage from '.';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';
import { ERROR_TEXT, INSTALL_LIST_TITLE, LOADING_TEXT as INSTALL_LOADING_TEXT } from '../../components/install-list/constants';
import { MISSING_TITLE } from '../../components/install-list/install-line/constants';
import { RETRY_TEXT } from '../../components/load-error/constants';
import {
  CHAIN_LABEL, LOAD_ERROR_TEXT, LOADING_TEXT, PEDALS_LABEL
} from '../../components/signal-chain/constants';
import { EXPORT_TEXT, NAME_LABEL } from './board-head/constants';
import { EMPTY_OWN_TEXT, EMPTY_SHARED_TEXT, REMOVE_MISSING_TEXT } from './constants';

// Utils
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';
import { mockMatchMedia } from '../../test-utils/media-query';
import { holdPluginRequests } from '../../test-utils/plugin-requests';

const ABGATE = { _id: 'abgate', label: 'abGate', brand: 'Antanas', categories: ['Dynamics'], uri: 'urn:abgate' };
const AUTOFILTER = { _id: 'c-autofilter', label: 'AutoFilter', brand: 'CAPS', categories: ['Filter'], uri: 'urn:autofilter' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack', categories: ['Distortion'] };
const CATALOGUE = [ABGATE, AUTOFILTER, DISTORTION];
const BOARD = {
  name: 'Funky wah rig',
  pedals: [
    { id: 'abgate', isOn: true },
    { id: 'c-autofilter', isOn: true },
    { id: 'rkr-distortion', isOn: false }
  ]
};

const MEMBER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa', role: 'member'
};
const SIGNED_IN = { status: ACCOUNT_STATUS.SIGNED_IN, member: MEMBER };

// Lets the answers of the requests started so far reach the page
const flushAnswers = () => act(async () => {});

/**
 * Builds the answer of a fetch with a JSON body.
 *
 * @param {Object} params
 * @param {*} params.body - Body of the answer.
 * @param {number} [params.status] - Its status, 200 by default.
 * @returns {Object} The answer.
 */
const jsonAnswer = ({ body, status = 200 }) => ({
  ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body)
});

describe('BoardPage', () => {
  let location;

  // Keeps the location shown for the assertions
  const LocationSpy = () => {
    location = useLocation();
    return null;
  };

  /**
   * Renders the page at a URL, with a board in the browser and an API that answers the plugins it
   * knows among those asked for.
   *
   * @param {Object} [params]
   * @param {string} [params.url] - URL the router starts at.
   * @param {Object | null} [params.board] - Board kept by the browser, none for a first visit.
   * @param {Object} [params.account] - Session of the visitor, unknown by default.
   */
  const renderPage = async ({ url = '/board', board = BOARD, account } = {}) => {
    if (board) window.localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(board));
    render(
      <Provider store={setupStore({ preloadedState: account ? { account } : undefined })}>
        <MemoryRouter initialEntries={[url]}>
          <LocationSpy />
          <Routes>
            <Route path="/board" element={<BoardPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );
    await flushAnswers();
  };

  const getChain = () => screen.getByRole('region', { name: CHAIN_LABEL });
  const getSlotTitles = () => {
    const list = within(getChain()).queryByRole('list', { name: PEDALS_LABEL });
    return list ? [...list.querySelectorAll('.chain-slot-title')].map(title => title.textContent) : [];
  };
  const queryInstallList = () => screen.queryByRole('region', { name: INSTALL_LIST_TITLE });
  const queryInstallLink = () => screen.queryByRole('link', { name: INSTALL_LIST_TITLE });
  const getInstallNames = () => [...queryInstallList().querySelectorAll('.install-line-name')]
    .map(name => name.textContent);
  const getIncompleteText = () => queryInstallList().querySelector('.install-list-incomplete')?.textContent;
  const storedBoard = () => JSON.parse(window.localStorage.getItem(BOARD_STORAGE_KEY));
  const getSummary = () => document.querySelector('.board-head-summary').textContent;
  const countPlaces = () => getChain().querySelectorAll('.chain-slot-placeholder').length;
  const queryFailure = () => within(getChain()).queryByRole('alert');
  const clickRetry = () => fireEvent.click(within(getChain()).getByRole('button', { name: RETRY_TEXT }));
  const isExportDisabled = () => screen.getByRole('button', { name: EXPORT_TEXT }).disabled;
  // The region of the page, beside those of the rack and of the toast
  const getStatusRegion = () => document.querySelector('.board-page > p[role="status"]');

  beforeEach(() => {
    vi.spyOn(PedalboardService, 'findPluginsByIds').mockImplementation(async ids => ({
      data: CATALOGUE.filter(plugin => ids.includes(plugin._id))
    }));
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: CATALOGUE });
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('own board', () => {
    it('shows the board of the browser: its name, its chain in order and the rack', async () => {
      await renderPage();

      expect(document.title).toBe('My pedalboard - Pedalboards');
      expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toMatch(/\/board$/);
      const heading = screen.getByRole('heading', { level: 1, name: 'My pedalboard' });
      expect(heading.getAttribute('tabindex')).toBe('-1');
      expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('Funky wah rig');
      expect(getSlotTitles()).toEqual(['abGate', 'AutoFilter', 'Distortion']);
      expect(getSummary()).toBe('3 pedals in the chain, 1 bypassed');
      expect(screen.getByRole('region', { name: 'Add from the rack' })).toBeDefined();
    });

    it('starts empty on a first visit', async () => {
      await renderPage({ board: null });

      expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('My pedalboard');
      expect(getSlotTitles()).toEqual([]);
      expect(within(getChain()).getByText(EMPTY_OWN_TEXT)).toBeDefined();
      expect(getSummary()).toBe('No pedal in the chain yet');
    });

    it('renames the board, and keeps the name', async () => {
      await renderPage();

      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), { target: { value: 'Ambient pad' } });

      expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('Ambient pad');
      expect(storedBoard().name).toBe('Ambient pad');
    });

    it('adds a pedal from the rack at the end of the chain, and selects it', async () => {
      await renderPage({ board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] } });

      fireEvent.click(screen.getByRole('button', { name: 'Add Distortion to the chain' }));
      await flushAnswers();

      expect(getSlotTitles()).toEqual(['abGate', 'Distortion']);
      expect(screen.getByRole('button', { name: 'Distortion', pressed: true })).toBeDefined();
      const panel = screen.getByRole('complementary', { name: 'Selected pedal' });
      expect(within(panel).getByText('Distortion')).toBeDefined();
      expect(storedBoard().pedals).toEqual([{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: true }]);
    });

    it('takes a pedal out of the chain from the rack', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Add abGate to the chain', pressed: true }));

      expect(getSlotTitles()).toEqual(['AutoFilter', 'Distortion']);
    });

    it('bypasses a pedal and turns it on again', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'AutoFilter on, click to bypass' }));

      expect(getSummary()).toBe('3 pedals in the chain, 2 bypassed');
      expect(storedBoard().pedals[1]).toEqual({ id: 'c-autofilter', isOn: false });

      fireEvent.click(screen.getByRole('button', { name: 'AutoFilter bypassed, click to turn on' }));

      expect(getSummary()).toBe('3 pedals in the chain, 1 bypassed');
    });

    it('moves a pedal, and keeps the focus on its button', async () => {
      await renderPage();
      const button = screen.getByRole('button', { name: 'Move abGate later' });
      button.focus();

      fireEvent.click(button);

      expect(getSlotTitles()).toEqual(['AutoFilter', 'abGate', 'Distortion']);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move abGate later' }));
    });

    it('selects a pedal of the chain, which the panel shows with its place and state', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Distortion' }));

      const panel = screen.getByRole('complementary', { name: 'Selected pedal' });
      expect(within(panel).getByText('03')).toBeDefined();
      expect(within(panel).getByText('BYPASS')).toBeDefined();
      expect(within(panel).getByRole('link', { name: 'Open controls of Distortion' }).getAttribute('href'))
        .toBe('/plugin/rkr-distortion');
    });

    it('gives the focus to the next remove button once a pedal is taken out', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Remove AutoFilter' }));

      expect(getSlotTitles()).toEqual(['abGate', 'Distortion']);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Distortion' }));
    });

    it('gives the focus to the previous remove button once the last pedal is taken out', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Remove Distortion' }));

      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove AutoFilter' }));
    });

    it('gives the focus to the chain once its only pedal is taken out', async () => {
      await renderPage({ board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] } });

      fireEvent.click(screen.getByRole('button', { name: 'Remove abGate' }));

      expect(getSlotTitles()).toEqual([]);
      expect(document.activeElement).toBe(getChain());
      expect(within(getChain()).getByText(EMPTY_OWN_TEXT)).toBeDefined();
    });

    it('offers a signed-out visitor to sign in or to keep the board in this browser', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));

      const dialog = screen.getByRole('dialog', { name: 'Keep this board everywhere' });
      expect(within(dialog).getByRole('link', { name: 'Sign in to save it' }).getAttribute('href'))
        .toBe('/signin?next=%2Fme%2Fboards');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.querySelector('.board-toast')).toBeNull();
    });

    it('keeps the board in this browser, which the button and a toast tell', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));
      fireEvent.click(screen.getByRole('button', { name: 'Keep it in this browser' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('button', { name: 'Saved' })).toBeDefined();
      expect(document.querySelector('.board-toast-text').textContent).toBe('Funky wah rig saved in this browser');
      expect(storedBoard()).toEqual({ ...BOARD, accountId: null });
    });

    it('says when the browser refuses to save', async () => {
      await renderPage();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));
      fireEvent.click(screen.getByRole('button', { name: 'Keep it in this browser' }));

      expect(document.querySelector('.board-toast-failed')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'Save board' })).toBeDefined();
    });

    it('saves the board of a signed-in member to their account, then links it', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValue(jsonAnswer({
        body: { data: { ...BOARD, id: 'board-1', isPublic: false, slug: 'k7mq2x9pa4re' } }, status: 201
      }));
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));

      expect(screen.getByRole('button', { name: 'Saving…' })).toBeDefined();
      await flushAnswers();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('button', { name: 'Saved' })).toBeDefined();
      expect(document.querySelector('.board-toast-text').textContent).toBe('Funky wah rig saved to your account. My pedalboards');
      expect(screen.getByRole('link', { name: 'My pedalboards' }).getAttribute('href')).toBe('/me/boards');
      expect(window.fetch).toHaveBeenCalledWith('/api/me/boards', expect.objectContaining({ method: 'POST' }));
      expect(storedBoard().accountId).toBe('board-1');
    });

    it('says when the account of the member is full', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValue(jsonAnswer({ body: { msg: 'full' }, status: 409 }));
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));
      await flushAnswers();

      expect(document.querySelector('.board-toast-failed .board-toast-text').textContent)
        .toBe('Your account holds 100 pedalboards: delete one to save this one. My pedalboards');
      expect(screen.getByRole('button', { name: 'Save board' })).toBeDefined();
      expect(storedBoard()).toEqual(BOARD);
    });

    it('says when the session of the member ended, with a link back to the builder', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValue(jsonAnswer({ body: { msg: 'signed out' }, status: 401 }));
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));
      await flushAnswers();

      expect(document.querySelector('.board-toast-failed .board-toast-text').textContent)
        .toBe('Your session has ended: sign in again to save this board. Sign in');
      expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/signin?next=%2Fboard');
    });

    it('says when the account could not be reached', async () => {
      vi.spyOn(window, 'fetch').mockResolvedValue(jsonAnswer({ body: { msg: 'down' }, status: 500 }));
      await renderPage({ account: SIGNED_IN });

      fireEvent.click(screen.getByRole('button', { name: 'Save board' }));
      await flushAnswers();

      expect(document.querySelector('.board-toast-failed .board-toast-text').textContent)
        .toBe('Could not save to your account. Check your connection and try again.');
      expect(storedBoard()).toEqual(BOARD);
    });

    it('opens the share dialog with the link of the chain', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Share' }));

      const dialog = screen.getByRole('dialog', { name: 'Share this pedalboard' });
      const link = new URL(within(dialog).getByRole('textbox', { name: 'Link' }).value);
      expect(link.origin).toBe(window.location.origin);
      expect(link.pathname).toBe('/board');
      expect(link.searchParams.get('name')).toBe('Funky wah rig');
      expect(link.searchParams.get('chain')).toBe('abgate,c-autofilter,rkr-distortion~off');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('opens the export dialog with the JSON of the chain', async () => {
      await renderPage();

      fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));

      const dialog = screen.getByRole('dialog', { name: 'Export as JSON' });
      const json = JSON.parse(within(dialog).getByRole('region', { name: 'JSON of the pedalboard' }).textContent);
      expect(json.name).toBe('Funky wah rig');
      expect(json.chain.map(pedal => [pedal.position, pedal.plugin, pedal.enabled])).toEqual([
        [1, 'abgate', true], [2, 'c-autofilter', true], [3, 'rkr-distortion', false]
      ]);
      expect(json.chain[0].uri).toBe('urn:abgate');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('counts apart the pedals that the catalogue no longer has, and removes them', async () => {
      await renderPage({
        board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }, { id: 'gone', isOn: true }, { id: 'lost', isOn: false }] }
      });

      expect(getSlotTitles()).toEqual(['abGate']);
      expect(within(getChain()).getByText('2 pedals of your board are no longer in the catalogue.')).toBeDefined();

      fireEvent.click(screen.getByRole('button', { name: REMOVE_MISSING_TEXT }));
      await flushAnswers();

      expect(storedBoard().pedals).toEqual([{ id: 'abgate', isOn: true }]);
      expect(screen.queryByRole('button', { name: REMOVE_MISSING_TEXT })).toBeNull();
    });

    it('counts the pedals that the catalogue lacks in its line, even when it lacks them all', async () => {
      await renderPage({
        board: { name: 'Rig', pedals: [{ id: 'gone', isOn: true }, { id: 'lost', isOn: false }] }
      });

      expect(getSummary()).toBe('2 pedals in the chain, 1 bypassed');
      expect(within(getChain()).queryByText(EMPTY_OWN_TEXT)).toBeNull();
      expect(within(getChain()).getByText('2 pedals of your board are no longer in the catalogue.')).toBeDefined();
      expect(isExportDisabled()).toBe(false);
    });

    describe('adding pedals that fail to load', () => {
      const ONE_PEDAL_BOARD = { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] };
      const getRackButton = title => screen.getByRole('button', { name: `Add ${title} to the chain` });

      // The board of one pedal, shown, then another added from the rack, whose request fails
      const renderFailedAddition = async () => {
        const requests = holdPluginRequests(CATALOGUE);
        await renderPage({ board: ONE_PEDAL_BOARD });
        await requests[0].answer();
        fireEvent.click(getRackButton('Distortion'));
        await requests[1].fail();
        return requests;
      };

      it('keeps the pedals in view and the focus in the rack while the new one loads', async () => {
        const requests = holdPluginRequests(CATALOGUE);
        await renderPage({ board: ONE_PEDAL_BOARD });
        await requests[0].answer();
        const rackButton = getRackButton('Distortion');
        rackButton.focus();

        fireEvent.click(rackButton);

        expect(getSlotTitles()).toEqual(['abGate']);
        expect(countPlaces()).toBe(1);
        expect(getSummary()).toBe('2 pedals in the chain, all active');
        expect(isExportDisabled()).toBe(true);
        expect(document.activeElement).toBe(rackButton);

        await requests[1].answer();

        expect(getSlotTitles()).toEqual(['abGate', 'Distortion']);
        expect(countPlaces()).toBe(0);
        expect(isExportDisabled()).toBe(false);
        expect(document.activeElement).toBe(rackButton);
      });

      it('forgets the failure of a pedal taken out, then added again, until the answer', async () => {
        const requests = await renderFailedAddition();
        expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);

        fireEvent.click(getRackButton('Distortion'));
        expect(queryFailure()).toBeNull();
        expect(requests).toHaveLength(2);

        fireEvent.click(getRackButton('Distortion'));

        expect(queryFailure()).toBeNull();
        expect(getIncompleteText()).toBeUndefined();
        expect(getSlotTitles()).toEqual(['abGate']);
        expect(countPlaces()).toBe(1);
        expect(requests).toHaveLength(3);

        await requests[2].fail();

        expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);
        expect(getIncompleteText()).toBe('This list is not complete: Distortion could not be loaded.');
      });

      it('asks for both pedals at once when another is added after a failure', async () => {
        const requests = await renderFailedAddition();

        fireEvent.click(getRackButton('AutoFilter'));

        expect(requests[2].ids).toEqual(['rkr-distortion', 'c-autofilter']);
        expect(queryFailure()).toBeNull();
        expect(getIncompleteText()).toBeUndefined();
        expect(getInstallNames()).toEqual(['abGate']);
        expect(within(queryInstallList()).getAllByRole('list')[0].getAttribute('aria-busy')).toBe('true');
        expect(countPlaces()).toBe(2);

        await requests[2].fail();
        expect(getIncompleteText()).toBe('This list is not complete: 2 pedals could not be loaded.');

        // One of the two leaves: the other is asked for again, without a failure until the answer
        fireEvent.click(getRackButton('AutoFilter'));
        expect(requests[3].ids).toEqual(['rkr-distortion']);
        expect(queryFailure()).toBeNull();
        expect(getIncompleteText()).toBeUndefined();
      });

      it('keeps the failure, without a request, when a loaded pedal leaves', async () => {
        const requests = await renderFailedAddition();

        fireEvent.click(screen.getByRole('button', { name: 'Remove abGate' }));

        expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);
        expect(requests).toHaveLength(2);
        expect(getSummary()).toBe('1 pedal in the chain, all active');
        expect(within(getChain()).queryByText(EMPTY_OWN_TEXT)).toBeNull();
      });
    });

    describe('across the width where the panels fit side by side', () => {
      const RACK_NAME = 'Add from the rack';
      const SELECTED_NAME = 'Selected pedal';
      const PANEL_NAMES = [RACK_NAME, SELECTED_NAME, INSTALL_LIST_TITLE];
      const STACKED_NAMES = [SELECTED_NAME, RACK_NAME, INSTALL_LIST_TITLE];
      const getPanelNames = () => screen.getAllByRole('heading', { level: 2 })
        .map(heading => heading.textContent)
        .filter(name => PANEL_NAMES.includes(name));
      const getFilter = () => screen.getByRole('searchbox', { name: 'Filter the rack' });

      afterEach(() => {
        delete window.matchMedia;
      });

      it('reads the selected pedal before the rack on a narrow screen, after it on a wide one', async () => {
        const { setMatches } = mockMatchMedia(true);
        await renderPage();
        expect(getPanelNames()).toEqual(STACKED_NAMES);

        act(() => setMatches(false));

        expect(getPanelNames()).toEqual(PANEL_NAMES);
      });

      it.each([
        ['narrow to wide', true],
        ['wide to narrow', false]
      ])('keeps the selected pedal, the filter and its focus, from %s', async (_case, isStacked) => {
        const { setMatches } = mockMatchMedia(isStacked);
        await renderPage();
        fireEvent.click(within(getChain()).getByRole('button', { name: 'AutoFilter' }));
        fireEvent.change(getFilter(), { target: { value: 'dist' } });
        getFilter().focus();

        act(() => setMatches(!isStacked));

        const panel = screen.getByRole('complementary', { name: SELECTED_NAME });
        expect(within(panel).getByText('AutoFilter')).toBeDefined();
        expect(getFilter().value).toBe('dist');
        expect(document.activeElement).toBe(getFilter());
        expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(1);
      });
    });

    describe('what to install', () => {
      it('lists the plugins of the chain in its order, bypassed ones included, after the rack', async () => {
        await renderPage();

        expect(getInstallNames()).toEqual(['abGate', 'AutoFilter', 'Distortion']);
        const rack = screen.getByRole('region', { name: 'Add from the rack' });
        expect(rack.compareDocumentPosition(queryInstallList()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(queryInstallLink().getAttribute('href')).toBe(`#${queryInstallList().id}`);
      });

      it('follows the chain when a pedal moves, goes and comes', async () => {
        await renderPage();

        fireEvent.click(screen.getByRole('button', { name: 'Move abGate later' }));
        expect(getInstallNames()).toEqual(['AutoFilter', 'abGate', 'Distortion']);

        fireEvent.click(screen.getByRole('button', { name: 'Remove AutoFilter' }));
        expect(getInstallNames()).toEqual(['abGate', 'Distortion']);

        fireEvent.click(screen.getByRole('button', { name: 'Add AutoFilter to the chain' }));
        await flushAnswers();
        expect(getInstallNames()).toEqual(['abGate', 'Distortion', 'AutoFilter']);
      });

      it('keeps the lines already there while a new pedal loads', async () => {
        await renderPage({ board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] } });
        let answer;
        PedalboardService.findPluginsByIds.mockReturnValue(new Promise((resolve) => { answer = resolve; }));

        fireEvent.click(screen.getByRole('button', { name: 'Add Distortion to the chain' }));
        await flushAnswers();

        expect(getInstallNames()).toEqual(['abGate']);
        expect(within(queryInstallList()).getAllByRole('list')[0].getAttribute('aria-busy')).toBe('true');
        expect(queryInstallLink()).not.toBeNull();

        await act(async () => answer({ data: [DISTORTION] }));

        expect(getInstallNames()).toEqual(['abGate', 'Distortion']);
        expect(within(queryInstallList()).getAllByRole('list')[0].getAttribute('aria-busy')).toBe('false');
      });

      it('says which pedal is not in the catalogue, at its place', async () => {
        await renderPage({
          board: { name: 'Rig', pedals: [{ id: 'gone', isOn: true }, { id: 'abgate', isOn: true }] }
        });

        expect(getInstallNames()).toEqual([MISSING_TITLE, 'abGate']);
      });

      it('lists a pedal that is not in the catalogue when the chain has no other', async () => {
        await renderPage({ board: { name: 'Rig', pedals: [{ id: 'gone', isOn: true }] } });

        expect(getInstallNames()).toEqual([MISSING_TITLE]);
        expect(queryInstallLink()).not.toBeNull();
      });

      it('shows neither the list nor its link for an empty chain', async () => {
        await renderPage({ board: null });

        expect(queryInstallList()).toBeNull();
        expect(queryInstallLink()).toBeNull();
      });

      it('announces the list while the pedals load, without its link', async () => {
        PedalboardService.findPluginsByIds.mockReturnValue(new Promise(() => {}));
        await renderPage();

        expect(within(queryInstallList()).getByText(INSTALL_LOADING_TEXT)).toBeDefined();
        expect(queryInstallLink()).toBeNull();
      });

      it('says which added pedal failed to load, above the lines that stay', async () => {
        await renderPage({ board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] } });
        PedalboardService.findPluginsByIds.mockRejectedValue(new Error('Network'));

        fireEvent.click(screen.getByRole('button', { name: 'Add Distortion to the chain' }));
        await flushAnswers();

        expect(getIncompleteText()).toBe('This list is not complete: Distortion could not be loaded.');
        expect(getInstallNames()).toEqual(['abGate']);
        expect(queryInstallLink()).not.toBeNull();
        expect(within(getChain()).getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

      });

      it('takes the sentence away once the failed pedals leave the board', async () => {
        await renderPage({ board: { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] } });
        PedalboardService.findPluginsByIds.mockRejectedValue(new Error('Network'));
        const rackButton = screen.getByRole('button', { name: 'Add Distortion to the chain' });

        fireEvent.click(rackButton);
        await flushAnswers();
        expect(getIncompleteText()).toBeDefined();

        fireEvent.click(rackButton);
        await flushAnswers();

        expect(getIncompleteText()).toBeUndefined();
        expect(getInstallNames()).toEqual(['abGate']);
        expect(queryInstallLink()).not.toBeNull();
      });

      it('shows no list after a failure of the whole board, without its link', async () => {
        PedalboardService.findPluginsByIds.mockRejectedValue(new Error('Network'));
        await renderPage();

        expect(within(queryInstallList()).getByText(ERROR_TEXT)).toBeDefined();
        expect(within(queryInstallList()).queryByRole('list')).toBeNull();
        expect(queryInstallLink()).toBeNull();
      });
    });
  });

  describe('shared link', () => {
    const SHARED_URL = '/board?name=Shared+rig&chain=rkr-distortion~off,nope,abgate';

    it('shows the chain of the link, read only, without touching the own board', async () => {
      await renderPage({ url: SHARED_URL });

      expect(document.title).toBe('Shared pedalboard - Pedalboards');
      expect(screen.getByRole('heading', { level: 1, name: 'Shared pedalboard' })).toBeDefined();
      expect(screen.queryByRole('textbox', { name: NAME_LABEL })).toBeNull();
      expect(screen.getByText('Shared rig')).toBeDefined();
      expect(getSlotTitles()).toEqual(['Distortion', 'abGate']);
      expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
      expect(screen.queryByRole('region', { name: 'Add from the rack' })).toBeNull();
      expect(within(getChain()).getByText('1 pedal of this link is not in the catalogue.')).toBeDefined();
      expect(screen.queryByRole('button', { name: REMOVE_MISSING_TEXT })).toBeNull();
      expect(storedBoard()).toEqual(BOARD);
    });

    it('warns that copying replaces the own board', async () => {
      await renderPage({ url: SHARED_URL });

      expect(screen.getByText(/Copying it replaces your pedalboard of 3 pedals\./)).toBeDefined();
    });

    it('copies the known pedals to the own board, then shows it', async () => {
      await renderPage({ url: SHARED_URL });

      fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboard' }));
      await flushAnswers();

      expect(location.pathname).toBe('/board');
      expect(location.search).toBe('');
      expect(storedBoard()).toEqual({
        name: 'Shared rig',
        pedals: [{ id: 'rkr-distortion', isOn: false }, { id: 'abgate', isOn: true }],
        accountId: null
      });
      expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('Shared rig');
      expect(document.querySelector('.board-toast-text').textContent).toBe('Shared rig is now your pedalboard');
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'My pedalboard' }));
    });

    it('shares the link again, without the pedals that the catalogue lacks', async () => {
      await renderPage({ url: SHARED_URL });

      fireEvent.click(screen.getByRole('button', { name: 'Share' }));

      const link = new URL(screen.getByRole('textbox', { name: 'Link' }).value);
      expect(link.searchParams.get('chain')).toBe('rkr-distortion~off,abgate');
    });

    it.each([
      ['an empty chain', '/board?chain='],
      ['separators only', '/board?chain=,,,'],
      ['blank ids', '/board?chain=%20,~off']
    ])('shows an empty shared board for %s', async (description, url) => {
      await renderPage({ url });

      expect(screen.getByRole('heading', { level: 1, name: 'Shared pedalboard' })).toBeDefined();
      expect(within(getChain()).getByText(EMPTY_SHARED_TEXT)).toBeDefined();
      expect(storedBoard()).toEqual(BOARD);
    });

    it('counts the pedals of a link that the catalogue lacks, rather than calling it empty', async () => {
      await renderPage({ url: '/board?chain=abgate~on~off' });

      expect(getSummary()).toBe('1 pedal in the chain, 1 bypassed');
      expect(within(getChain()).getByText('1 pedal of this link is not in the catalogue.')).toBeDefined();
      expect(within(getChain()).queryByText(EMPTY_SHARED_TEXT)).toBeNull();
    });

    it('shows the own board for a link with a name and no chain', async () => {
      await renderPage({ url: '/board?name=Only+a+name' });

      expect(screen.getByRole('heading', { level: 1, name: 'My pedalboard' })).toBeDefined();
      expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('Funky wah rig');
    });

    it('drops the repeated pedals of a link edited by hand', async () => {
      await renderPage({ url: '/board?chain=abgate,abgate~off,c-autofilter' });

      expect(getSlotTitles()).toEqual(['abGate', 'AutoFilter']);
    });

    it('lists what to install after the selected pedal, without a link to it', async () => {
      await renderPage({ url: SHARED_URL });

      expect(getInstallNames()).toEqual(['Distortion', MISSING_TITLE, 'abGate']);
      const panel = screen.getByRole('complementary', { name: 'Selected pedal' });
      expect(panel.compareDocumentPosition(queryInstallList()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(queryInstallLink()).toBeNull();
    });

    it('lists nothing to install for an empty chain', async () => {
      await renderPage({ url: '/board?chain=' });

      expect(queryInstallList()).toBeNull();
    });
  });

  describe.each([
    ['the own board', { board: BOARD }],
    ['a shared link', { url: '/board?name=Rig&chain=abgate,c-autofilter,rkr-distortion~off' }]
  ])('the pedals of %s', (_case, page) => {
    const SUMMARY = '3 pedals in the chain, 1 bypassed';
    const TITLES = ['abGate', 'AutoFilter', 'Distortion'];

    // Neither while they load nor after a failure is the board empty
    const expectNoEmptyText = () => {
      expect(getSummary()).toBe(SUMMARY);
      expect(within(getChain()).queryByText(EMPTY_OWN_TEXT)).toBeNull();
      expect(within(getChain()).queryByText(EMPTY_SHARED_TEXT)).toBeNull();
    };

    it('hold their places while they load, without an export', async () => {
      const requests = holdPluginRequests(CATALOGUE);
      await renderPage(page);

      expectNoEmptyText();
      expect(countPlaces()).toBe(3);
      expect(queryFailure()).toBeNull();
      expect(isExportDisabled()).toBe(true);

      await requests[0].answer();

      expectNoEmptyText();
      expect(countPlaces()).toBe(0);
      expect(getSlotTitles()).toEqual(TITLES);
      expect(isExportDisabled()).toBe(false);
    });

    it('say that they failed to load, then load on demand, the focus on the chain', async () => {
      const requests = holdPluginRequests(CATALOGUE);
      await renderPage(page);
      await requests[0].fail();

      expectNoEmptyText();
      expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);
      expect(countPlaces()).toBe(0);
      expect(isExportDisabled()).toBe(true);

      clickRetry();

      expectNoEmptyText();
      expect(requests).toHaveLength(2);
      expect(queryFailure()).toBeNull();
      expect(countPlaces()).toBe(3);
      expect(isExportDisabled()).toBe(true);
      expect(document.activeElement).toBe(getChain());

      await requests[1].fail();

      expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);
      expect(screen.getAllByText(LOAD_ERROR_TEXT)).toHaveLength(1);

      clickRetry();
      await requests[2].answer();

      expectNoEmptyText();
      expect(queryFailure()).toBeNull();
      expect(getSlotTitles()).toEqual(TITLES);
      expect(isExportDisabled()).toBe(false);
      expect(document.activeElement).toBe(getChain());
    });

    it('are read as loading again after a failure', async () => {
      const requests = holdPluginRequests(CATALOGUE);
      await renderPage(page);
      await requests[0].fail();
      await waitPastLiveRegionSettling();
      expect(getStatusRegion().textContent).toBe('');

      clickRetry();

      await waitFor(() => expect(getStatusRegion().textContent).toBe(LOADING_TEXT));

      await requests[1].fail();
      expect(getStatusRegion().textContent).toBe('');
      expect(queryFailure().textContent).toBe(LOAD_ERROR_TEXT);
    });
  });

  describe('its status region', () => {
    // Holds the answer of the pedals until the test gives it
    const holdPedals = () => {
      const answers = [];
      PedalboardService.findPluginsByIds.mockImplementation(() => new Promise((resolve) => {
        answers.push(resolve);
      }));
      return () => answers.forEach(answer => answer({ data: CATALOGUE }));
    };

    it('is in the page, empty, when the request of the pedals starts', async () => {
      const regionTexts = [];
      PedalboardService.findPluginsByIds.mockImplementation(() => {
        regionTexts.push(getStatusRegion()?.textContent);
        return new Promise(() => {});
      });
      await renderPage();

      expect(regionTexts).toEqual(['']);
    });

    it.each([
      ['the own board', '/board'],
      ['a shared link', '/board?name=Rig&chain=abgate,rkr-distortion~off']
    ])('reads the waiting once settled, while the pedals of %s load', async (description, url) => {
      holdPedals();
      await renderPage({ url });

      await waitFor(() => expect(getStatusRegion().textContent).toBe(LOADING_TEXT));
      expect(within(getChain()).queryByText(LOADING_TEXT)).toBeNull();
    });

    it('reads nothing once the pedals have loaded, in the same region', async () => {
      const answerPedals = holdPedals();
      await renderPage();
      const region = getStatusRegion();
      await waitFor(() => expect(region.textContent).toBe(LOADING_TEXT));

      await act(async () => answerPedals());

      expect(getSlotTitles()).toEqual(['abGate', 'AutoFilter', 'Distortion']);
      expect(getStatusRegion()).toBe(region);
      expect(region.textContent).toBe('');
    });

    it('never reads a waiting that ends before it settles', async () => {
      await renderPage();

      await waitPastLiveRegionSettling();

      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads nothing for an empty board, which loads no pedal', async () => {
      await renderPage({ board: null });

      await waitPastLiveRegionSettling();

      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads nothing when the pedals fail to load, leaving the failure to the alert', async () => {
      PedalboardService.findPluginsByIds.mockRejectedValue(new Error('offline'));
      await renderPage();

      await waitPastLiveRegionSettling();

      expect(within(getChain()).getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);
      expect(getStatusRegion().textContent).toBe('');
    });
  });
});
