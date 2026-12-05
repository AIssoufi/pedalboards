// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { screen } from '@testing-library/react';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import EditPlugin from './index';

// Constants
import { EDIT_PLUGIN_ROUTE, PLUGINS_PATH } from '../../utils/admin-paths/constants';
import { toEditPluginPath } from '../../utils/admin-paths';

const GATE = {
  _id: 'gate',
  name: 'Gate',
  label: 'Noise gate',
  brand: 'MDA',
  categories: ['Dynamics'],
  description: 'Cuts the noise',
  controlPorts: []
};

const REVERB = { _id: 'reverb', name: 'Reverb', brand: 'TAP' };

// Routes of the page: the edit route, and any other address, where the page has no route id
const ROUTES = [
  { path: EDIT_PLUGIN_ROUTE, element: <EditPlugin /> },
  { path: '*', element: <EditPlugin /> }
];

/**
 * Renders the page at an entry of the history, and gives a function that moves it to the plugin
 * of another id, as a click on a link would, without unmounting the page.
 */
const renderAtEntry = entry => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [entry] });
  const view = render(<RouterProvider router={router} />);
  const goToPlugin = id => act(() => router.navigate(toEditPluginPath(id)));

  return { ...view, router, goToPlugin };
};

const renderEditPage = id => renderAtEntry(toEditPluginPath(id));

const readTitle = () => screen.getByRole('heading', { level: 1 }).textContent;
const readAlert = () => screen.queryByRole('alert')?.textContent ?? null;

describe('EditPlugin', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'getPlugin').mockResolvedValue({ data: GATE });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells that the plugin of the route loads, then fills the form with it', async () => {
    renderEditPage('gate');

    expect(readTitle()).toBe('Edit the plugin');
    expect(screen.getByRole('status').textContent).toBe('Loading the plugin…');

    await flushPromises();

    expect(PedalboardService.getPlugin).toHaveBeenCalledWith('gate');
    expect(readTitle()).toBe('Edit Noise gate');
    expect(screen.getByRole('textbox', { name: 'Description' }).value).toBe('Cuts the noise');
  });

  it('shows the message of a save that the navigation carried once, then drops it', async () => {
    const { router } = renderAtEntry({
      pathname: '/plugins/gate/edit', state: { savedMessage: 'Noise gate created' }
    });
    await flushPromises();

    expect(screen.getByText('Noise gate created')).toBeTruthy();
    expect(router.state.location.state).toBeNull();
    expect(router.state.location.pathname).toBe('/plugins/gate/edit');
  });

  it('shows the message of a plugin that cannot be loaded', async () => {
    PedalboardService.getPlugin.mockRejectedValue(new Error('plugin not found'));
    renderEditPage('gate');
    await flushPromises();

    expect(readAlert()).toBe('plugin not found');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('form')).toBeNull();
  });

  it.each([
    ['an empty body', null],
    ['no plugin', {}],
    ['a plugin that is a text', { data: 'Reverb' }],
    ['a list', { data: [GATE] }]
  ])('tells an answer with %s', async (label, response) => {
    PedalboardService.getPlugin.mockResolvedValue(response);
    renderEditPage('gate');
    await flushPromises();

    expect(readAlert()).toBe('The plugin service gave no plugin back');
    expect(document.querySelector('form')).toBeNull();
  });

  it('fills the form with the plugin of a new route id', async () => {
    const view = renderEditPage('gate');
    await flushPromises();
    PedalboardService.getPlugin.mockResolvedValue({ data: REVERB });
    await view.goToPlugin('reverb');
    await flushPromises();

    expect(PedalboardService.getPlugin.mock.calls).toEqual([['gate'], ['reverb']]);
    expect(readTitle()).toBe('Edit Reverb');
  });

  it('shows no previous plugin while the plugin of a new route id loads', async () => {
    PedalboardService.getPlugin.mockRejectedValueOnce(new Error('plugin not found'));
    const view = renderEditPage('gate');
    await flushPromises();
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise(() => {}));
    await view.goToPlugin('reverb');

    expect(readAlert()).toBeNull();
    expect(readTitle()).toBe('Edit the plugin');
  });

  it('keeps the plugin of the new route id when the previous one answers last', async () => {
    let answerPreviousPlugin;
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise((resolve) => {
      answerPreviousPlugin = resolve;
    }));
    PedalboardService.getPlugin.mockResolvedValue({ data: REVERB });
    const view = renderEditPage('gate');
    await view.goToPlugin('reverb');
    await flushPromises();
    answerPreviousPlugin({ data: GATE });
    await flushPromises();

    expect(readTitle()).toBe('Edit Reverb');
  });

  it('updates nothing when the plugin answers after the page is left', async () => {
    let answerPlugin;
    vi.spyOn(console, 'error');
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise((resolve) => {
      answerPlugin = resolve;
    }));
    const view = renderEditPage('gate');
    view.unmount();
    answerPlugin({ data: GATE });
    await flushPromises();

    expect(console.error).not.toHaveBeenCalled();
  });

  it('requests nothing without a route id', async () => {
    renderAtEntry(PLUGINS_PATH);
    await flushPromises();

    expect(PedalboardService.getPlugin).not.toHaveBeenCalled();
    expect(readTitle()).toBe('Edit the plugin');
  });
});
