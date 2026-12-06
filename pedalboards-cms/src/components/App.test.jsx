// Services
import { MemberService, PedalboardService } from '../services';

// Utils
import { flushPromises, render } from '../test-utils';

// Components
import App from './App';

const GATE = { _id: 'gate', name: 'Gate', categories: [], controlPorts: [] };

const PLUGIN_PAGE = { data: [GATE], count: 1, currentPage: 1, numberPages: 1 };

// The owner, signed in on the site
const OWNER = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', image: null, role: 'owner'
};

// Renders the admin at an address, as a visit to it would
const renderAt = async route => {
  window.history.pushState({}, '', route);
  const view = render(<App />);
  await flushPromises();

  return view;
};

const readTitle = view => view.container.querySelector('main h1').textContent;

describe('App', () => {
  let view;

  beforeEach(() => {
    vi.spyOn(MemberService, 'getSignedInMember').mockResolvedValue({ data: OWNER });
    vi.spyOn(PedalboardService, 'getPlugins').mockResolvedValue(PLUGIN_PAGE);
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue(PLUGIN_PAGE);
    vi.spyOn(PedalboardService, 'getPlugin').mockResolvedValue({ data: GATE });
  });

  afterEach(() => {
    view.unmount();
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('lists the plugins at /plugins, beside the side bar', async () => {
    view = await renderAt('/plugins');

    expect(readTitle(view)).toBe('Plugins');
    expect(view.container.querySelector('.admin-layout > .sidebar')).not.toBeNull();
  });

  it('shows the form that adds a plugin at /plugins/new', async () => {
    view = await renderAt('/plugins/new');

    expect(readTitle(view)).toBe('Add a plugin');
  });

  it('edits the plugin of the address at /plugins/:id/edit', async () => {
    view = await renderAt('/plugins/gate/edit');

    expect(readTitle(view)).toBe('Edit Gate');
    expect(PedalboardService.getPlugin).toHaveBeenCalledWith('gate');
  });

  it.each(['/', '/plugin/add', '/plugins/gate', '/unknown'])(
    'redirects %s to the list of the plugins',
    async route => {
      view = await renderAt(route);

      expect(window.location.pathname).toBe('/plugins');
      expect(readTitle(view)).toBe('Plugins');
    }
  );
});
