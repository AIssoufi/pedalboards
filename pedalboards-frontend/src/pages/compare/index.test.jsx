// Dependencies
import {
  act, fireEvent, render, screen, waitFor, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import {
  MemoryRouter, Route, Routes, useLocation, useNavigate
} from 'react-router';

// Redux - store
import setupStore from '../../redux/store';

// Services
import { PedalboardService } from '../../services';

// Constants
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';
import { COMPARE_STORAGE_KEY } from '../../redux/compare/constants';

// Components
import ComparePage from '.';

// Utils
import { waitPastLiveRegionSettling } from '../../test-utils/live-region';
import { holdPluginRequests } from '../../test-utils/plugin-requests';

const PORT = { name: 'Gain', min: 0, max: 1 };
const ABGATE = {
  _id: 'abgate', label: 'abGate', brand: 'Antanas', controlPorts: [PORT]
};
const DISTORTION = {
  _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack', controlPorts: [PORT, PORT, PORT]
};
const AUTOFILTER = {
  _id: 'c-autofilter', label: 'AutoFilter', brand: 'CAPS', controlPorts: [PORT, PORT]
};
const PLUGINS = [ABGATE, DISTORTION, AUTOFILTER];

const LOAD_ERROR_TEXT = 'Could not load the plugins to compare. Check your connection and try again.';
const LOADING_TEXT = 'Loading plugins';

// Lets the answers of the requests started so far reach the page
const flushAnswers = () => act(async () => {});

describe('ComparePage', () => {
  let location;
  let navigate;

  // Keeps the location shown for the assertions, and the navigation for a test that changes it
  const LocationSpy = () => {
    location = useLocation();
    navigate = useNavigate();
    return null;
  };

  /**
   * Renders the page at a URL, with a compare selection in the browser and an API that answers
   * the plugins it knows among those asked for.
   *
   * @param {Object} params
   * @param {string} [params.url] - URL the router starts at.
   * @param {Array<{ id: string, label: string }>} [params.selection] - Selection of the browser.
   */
  const renderPage = async ({ url = '/compare', selection = [] } = {}) => {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(selection));
    render(
      <Provider store={setupStore()}>
        <MemoryRouter initialEntries={[url]}>
          <LocationSpy />
          <Routes>
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/plugins" element={null} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );
    await flushAnswers();
  };

  const toSelection = plugins => plugins.map(plugin => ({ id: plugin._id, label: plugin.label }));
  const columnNames = () => screen.queryAllByRole('columnheader').slice(1).map(header => within(header).getByRole('link').textContent);
  const storedSelection = () => JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY));
  const getHeading = () => screen.getByRole('heading', { level: 1, name: 'Compare plugins' });

  beforeEach(() => {
    vi.spyOn(PedalboardService, 'findPluginsByIds').mockImplementation(async ids => ({
      data: PLUGINS.filter(plugin => ids.includes(plugin._id))
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('compares the plugins of the selection, in its order', async () => {
    await renderPage({ selection: toSelection([DISTORTION, ABGATE]) });

    expect(getHeading()).toBeDefined();
    expect(screen.getByText('2 plugins side by side, up to 4')).toBeDefined();
    expect(columnNames()).toEqual(['Distortion', 'abGate']);
    expect(PedalboardService.findPluginsByIds).toHaveBeenCalledWith(['rkr-distortion', 'abgate']);
  });

  it('compares the plugins of a shared link rather than the selection', async () => {
    await renderPage({ url: '/compare?ids=c-autofilter,abgate', selection: toSelection([DISTORTION]) });

    expect(columnNames()).toEqual(['AutoFilter', 'abGate']);
  });

  it('degrades a link with repeated, blank, unknown and extra ids', async () => {
    await renderPage({ url: '/compare?ids=abgate,abgate,,nope,rkr-distortion,x,c-autofilter' });

    expect(PedalboardService.findPluginsByIds).toHaveBeenCalledWith(['abgate', 'nope', 'rkr-distortion', 'x']);
    expect(columnNames()).toEqual(['abGate', 'Distortion']);
  });

  it('highlights the plugin with the most controls', async () => {
    await renderPage({ selection: toSelection(PLUGINS) });

    const controls = within(screen.getByRole('rowheader', { name: 'Controls' }).closest('tr')).getAllByRole('cell');
    expect(controls.map(cell => cell.textContent)).toEqual(['1', '3 (most controls)', '2']);
  });

  it('puts a compared plugin on the pedalboard from the action row', async () => {
    await renderPage({ selection: toSelection([ABGATE, DISTORTION]) });

    fireEvent.click(screen.getByRole('button', { name: 'Add to board, Distortion', pressed: false }));

    expect(screen.getByRole('button', { name: 'On your board, Distortion', pressed: true })).toBeDefined();
    expect(JSON.parse(window.localStorage.getItem(BOARD_STORAGE_KEY)).pedals).toEqual([{ id: 'rkr-distortion', isOn: true }]);
  });

  it('links back to the catalogue to add a plugin', async () => {
    await renderPage({ selection: toSelection([ABGATE]) });

    expect(screen.getByRole('link', { name: 'Add a plugin' }).getAttribute('href')).toBe('/plugins');
  });

  it('asks again for the plugins that failed to load, from the button of the failure', async () => {
    const url = '/compare?ids=abgate,rkr-distortion';
    const requests = holdPluginRequests(PLUGINS);
    await renderPage({ url });
    await requests[0].fail();
    const retry = () => fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

    retry();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.activeElement).toBe(getHeading());

    await requests[1].fail();
    expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

    retry();
    await requests[2].answer();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(columnNames()).toEqual(['abGate', 'Distortion']);
    expect(document.activeElement).toBe(getHeading());
    expect(requests.map(({ ids }) => ids)).toEqual(Array(3).fill(['abgate', 'rkr-distortion']));
    expect(`${location.pathname}${location.search}`).toBe(url);
  });

  describe('removing a column', () => {
    it('takes the plugin out of the selection, then focuses the next remove button', async () => {
      await renderPage({ selection: toSelection(PLUGINS) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove Distortion from comparison' }));

      expect(columnNames()).toEqual(['abGate', 'AutoFilter']);
      expect(storedSelection().map(item => item.id)).toEqual(['abgate', 'c-autofilter']);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove AutoFilter from comparison' }));
      expect(PedalboardService.findPluginsByIds).toHaveBeenCalledTimes(1);
    });

    it('focuses the button of the previous column once the last one is removed', async () => {
      await renderPage({ selection: toSelection([ABGATE, DISTORTION]) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove Distortion from comparison' }));

      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove abGate from comparison' }));
    });

    it('shows the empty state and focuses the heading once no column is left', async () => {
      await renderPage({ selection: toSelection([ABGATE]) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove abGate from comparison' }));

      expect(screen.getByText('Nothing to compare yet')).toBeDefined();
      expect(document.activeElement).toBe(getHeading());
    });

    it('takes the plugin out of a shared link, leaving a selection that lacks it', async () => {
      await renderPage({ url: '/compare?ids=abgate,rkr-distortion', selection: toSelection([AUTOFILTER]) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove abGate from comparison' }));
      await flushAnswers();

      expect(location.search).toBe('?ids=rkr-distortion');
      expect(columnNames()).toEqual(['Distortion']);
      expect(storedSelection()).toEqual(toSelection([AUTOFILTER]));
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Distortion from comparison' }));
    });

    it('takes the plugin out of both the link and the selection that hold it', async () => {
      await renderPage({ url: '/compare?ids=abgate,rkr-distortion', selection: toSelection([ABGATE, DISTORTION]) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove abGate from comparison' }));
      await flushAnswers();

      expect(location.search).toBe('?ids=rkr-distortion');
      expect(storedSelection()).toEqual(toSelection([DISTORTION]));
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Distortion from comparison' }));
    });

    it('keeps an empty link once its last plugin is removed, rather than showing the selection', async () => {
      await renderPage({ url: '/compare?ids=abgate', selection: toSelection([DISTORTION]) });

      fireEvent.click(screen.getByRole('button', { name: 'Remove abGate from comparison' }));
      await flushAnswers();

      expect(location.search).toBe('?ids=');
      expect(screen.getByText('Nothing to compare yet')).toBeDefined();
      expect(document.activeElement).toBe(getHeading());
    });
  });

  describe('without a plugin', () => {
    it('says how to fill the table, without a request', async () => {
      await renderPage();

      expect(screen.getByText('Nothing to compare yet')).toBeDefined();
      expect(screen.getByRole('link', { name: 'Browse the catalogue' }).getAttribute('href')).toBe('/plugins');
      expect(screen.queryByRole('link', { name: 'Add a plugin' })).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      expect(PedalboardService.findPluginsByIds).not.toHaveBeenCalled();
    });

    it('shows the empty state for a link whose plugins do not exist', async () => {
      await renderPage({ url: '/compare?ids=nope,gone' });

      expect(screen.getByText('Nothing to compare yet')).toBeDefined();
    });

    it('shows the empty state for an empty link, whatever the selection', async () => {
      await renderPage({ url: '/compare?ids=', selection: toSelection([ABGATE]) });

      expect(screen.getByText('Nothing to compare yet')).toBeDefined();
      expect(PedalboardService.findPluginsByIds).not.toHaveBeenCalled();
    });
  });

  describe('its status region', () => {
    // The only status of the page, which throws when there are several
    const getStatusRegion = () => screen.getByRole('status');

    it('is in the page, empty, when the request of the plugins starts', async () => {
      const regionTexts = [];
      PedalboardService.findPluginsByIds.mockImplementation(() => {
        regionTexts.push(screen.queryAllByRole('status').map(region => region.textContent));
        return new Promise(() => {});
      });
      await renderPage({ selection: toSelection([ABGATE]) });

      expect(regionTexts).toEqual([['']]);
    });

    it('reads the waiting once settled, while the plugins load', async () => {
      PedalboardService.findPluginsByIds.mockImplementation(() => new Promise(() => {}));
      await renderPage({ selection: toSelection([ABGATE]) });

      await waitFor(() => expect(getStatusRegion().textContent).toBe(LOADING_TEXT));
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByText('Nothing to compare yet')).toBeNull();
    });

    it('reads nothing once the plugins have loaded, in the same region', async () => {
      let answer;
      PedalboardService.findPluginsByIds.mockImplementation(() => new Promise((resolve) => {
        answer = resolve;
      }));
      await renderPage({ selection: toSelection([ABGATE]) });
      const region = getStatusRegion();
      await waitFor(() => expect(region.textContent).toBe(LOADING_TEXT));

      await act(async () => answer({ data: [ABGATE] }));

      expect(columnNames()).toEqual(['abGate']);
      expect(getStatusRegion()).toBe(region);
      expect(region.textContent).toBe('');
    });

    it('never reads a waiting that ends before it settles', async () => {
      await renderPage({ selection: toSelection([ABGATE]) });

      await waitPastLiveRegionSettling();

      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads nothing when there is nothing to compare', async () => {
      await renderPage();

      await waitPastLiveRegionSettling();

      expect(getStatusRegion().textContent).toBe('');
    });

    it('reads nothing when the plugins fail to load, leaving the failure to the alert', async () => {
      PedalboardService.findPluginsByIds.mockRejectedValue(new Error('offline'));
      await renderPage({ selection: toSelection([ABGATE]) });

      await waitPastLiveRegionSettling();

      expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);
      expect(getStatusRegion().textContent).toBe('');
    });

    it('forgets the failure of a plugin that leaves, then comes back, until the answer', async () => {
      const requests = holdPluginRequests(PLUGINS);
      await renderPage({ url: '/compare?ids=abgate' });
      await requests[0].answer();
      act(() => navigate('/compare?ids=abgate,rkr-distortion'));
      await requests[1].fail();
      expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

      act(() => navigate('/compare?ids=abgate'));
      act(() => navigate('/compare?ids=abgate,rkr-distortion'));

      expect(requests).toHaveLength(3);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(columnNames()).toEqual(['abGate']);
      await waitFor(() => expect(getStatusRegion().textContent).toBe(LOADING_TEXT));

      await requests[2].fail();

      expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);
      expect(getStatusRegion().textContent).toBe('');
    });
  });
});
