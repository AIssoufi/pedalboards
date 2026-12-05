// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render, submitForm } from '../../test-utils';

// Components
import EditPlugin from './index';

// Constants
import { EDIT_PLUGIN_ROUTE, PLUGINS_PATH } from '../../utils/admin-paths/constants';
import { toEditPluginPath } from '../../utils/admin-paths';

const GATE = {
  _id: 'gate',
  name: 'Gate',
  label: 'Noise gate',
  uri: 'https://example.com/gate',
  version: '1.0.0',
  brand: 'MDA',
  categories: ['Dynamics'],
  description: 'Cuts the noise',
  controlPorts: []
};

const REVERB = { _id: 'reverb', name: 'Reverb' };

// Routes of the page: the edit route, and any other address, where the page has no route id
const ROUTES = [
  { path: EDIT_PLUGIN_ROUTE, element: <EditPlugin /> },
  { path: '*', element: <EditPlugin /> }
];

/**
 * Renders the page at an address, and gives a function that moves it to the plugin of another id,
 * as a click on a link of the side bar would, without unmounting the page.
 */
const renderAtPath = initialPath => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [initialPath] });
  const view = render(<RouterProvider router={router} />);
  const goToPlugin = id => act(() => router.navigate(toEditPluginPath(id)));

  return { ...view, goToPlugin };
};

const renderEditPage = id => renderAtPath(toEditPluginPath(id));

const readField = ({ container, name }) => container.querySelector(`[name="${name}"]`);

describe('EditPlugin', () => {
  let view;

  beforeEach(() => {
    vi.spyOn(PedalboardService, 'getPlugin').mockResolvedValue({ data: GATE });
    vi.spyOn(PedalboardService, 'updatePlugin').mockResolvedValue({ data: GATE });
  });

  afterEach(() => {
    if (view) view.unmount();
    view = undefined;
    vi.restoreAllMocks();
  });

  it('fills the edit form with the plugin of the route', async () => {
    view = renderEditPage('gate');
    await flushPromises();

    const { container } = view;

    expect(PedalboardService.getPlugin).toHaveBeenCalledWith('gate');
    expect(container.querySelector('h1').textContent).toBe('Edit the plugin');
    expect(readField({ container, name: 'name' }).value).toBe('Gate');
    expect(readField({ container, name: 'description' }).value).toBe('Cuts the noise');
  });

  it('saves the plugin under the id of the route', async () => {
    view = renderEditPage('gate');
    await flushPromises();
    submitForm(view.container.querySelector('form'));
    await flushPromises();

    const [[{ id, formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(id).toBe('gate');
    expect(formData.get('label')).toBe('Noise gate');
  });

  it('leaves empty the fields that the plugin does not have', async () => {
    PedalboardService.getPlugin.mockResolvedValue({ data: { _id: 'gate', name: 'Gate' } });
    view = renderEditPage('gate');
    await flushPromises();

    const { container } = view;

    expect(readField({ container, name: 'name' }).value).toBe('Gate');
    expect(readField({ container, name: 'label' }).value).toBe('');
    expect(readField({ container, name: 'categories' }).value).toBe('');
  });

  it('shows an empty edit form when the response has no plugin', async () => {
    PedalboardService.getPlugin.mockResolvedValue({});
    view = renderEditPage('gate');
    await flushPromises();

    expect(readField({ container: view.container, name: 'name' }).value).toBe('');
  });

  it('shows an empty edit form for an empty response body', async () => {
    PedalboardService.getPlugin.mockResolvedValue(null);
    view = renderEditPage('gate');
    await flushPromises();

    const { container } = view;

    expect(readField({ container, name: 'name' }).value).toBe('');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([
    ['null', null],
    ['a text', 'Reverb'],
    ['a number', 42],
    ['a list', [GATE]]
  ])('shows an empty edit form for a plugin that is %s', async (label, data) => {
    PedalboardService.getPlugin.mockResolvedValue({ data });
    view = renderEditPage('gate');
    await flushPromises();

    const nameField = readField({ container: view.container, name: 'name' });

    expect(nameField.value).toBe('');
  });

  it('stacks the error banner above the form, in one container', async () => {
    PedalboardService.getPlugin.mockRejectedValue(new Error('plugin not found'));
    view = renderEditPage('gate');
    await flushPromises();

    const [banner, form] = view.container.querySelector('.edit-plugin').children;

    expect(banner.getAttribute('role')).toBe('alert');
    expect(form.classList.contains('add-plugin')).toBe(true);
  });

  it('shows the message of a plugin that cannot be loaded', async () => {
    PedalboardService.getPlugin.mockRejectedValue(new Error('plugin not found'));
    view = renderEditPage('gate');
    await flushPromises();

    const { container } = view;

    expect(container.querySelector('[role="alert"]').textContent).toBe('plugin not found');
    expect(readField({ container, name: 'name' }).value).toBe('');
  });

  it('fills the form with the plugin of a new route id', async () => {
    view = renderEditPage('gate');
    await flushPromises();
    PedalboardService.getPlugin.mockResolvedValue({ data: REVERB });
    await view.goToPlugin('reverb');
    await flushPromises();

    expect(PedalboardService.getPlugin.mock.calls).toEqual([['gate'], ['reverb']]);
    expect(readField({ container: view.container, name: 'name' }).value).toBe('Reverb');
  });

  it('shows no previous plugin when the plugin of a new route id fails', async () => {
    view = renderEditPage('gate');
    await flushPromises();
    PedalboardService.getPlugin.mockRejectedValue(new Error('plugin not found'));
    await view.goToPlugin('reverb');
    await flushPromises();

    const { container } = view;

    expect(container.querySelector('[role="alert"]').textContent).toBe('plugin not found');
    expect(readField({ container, name: 'name' }).value).toBe('');
  });

  it('clears the message of a failed plugin while a new route id loads', async () => {
    PedalboardService.getPlugin.mockRejectedValueOnce(new Error('plugin not found'));
    view = renderEditPage('gate');
    await flushPromises();
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise(() => {}));
    await view.goToPlugin('reverb');

    expect(view.container.querySelector('[role="alert"]')).toBeNull();
  });

  it('keeps the plugin of the new route id when the previous one answers last', async () => {
    let answerPreviousPlugin;
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise((resolve) => {
      answerPreviousPlugin = resolve;
    }));
    PedalboardService.getPlugin.mockResolvedValue({ data: REVERB });
    view = renderEditPage('gate');
    await view.goToPlugin('reverb');
    await flushPromises();
    answerPreviousPlugin({ data: GATE });
    await flushPromises();

    expect(readField({ container: view.container, name: 'name' }).value).toBe('Reverb');
  });

  it('updates nothing when the plugin answers after the page is left', async () => {
    let answerPlugin;
    vi.spyOn(console, 'error');
    PedalboardService.getPlugin.mockReturnValueOnce(new Promise((resolve) => {
      answerPlugin = resolve;
    }));
    view = renderEditPage('gate');
    view.unmount();
    view = undefined;
    answerPlugin({ data: GATE });
    await flushPromises();

    expect(console.error).not.toHaveBeenCalled();
  });

  it('requests nothing without a route id', async () => {
    view = renderAtPath(PLUGINS_PATH);
    await flushPromises();

    expect(PedalboardService.getPlugin).not.toHaveBeenCalled();
    expect(view.container.querySelector('h1').textContent).toBe('Edit the plugin');
  });
});
