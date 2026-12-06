// Services
import { MemberService, PedalboardService, SubmissionService } from '../services';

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

const TAPE_ECHO = { _id: 'lm-tape-echo', name: 'LM Tape Echo', liveSince: null };

const PROPOSAL = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-tape-echo',
  fields: { brand: 'LM' },
  hasImage: false,
  status: 'pending',
  note: null,
  updatedAt: '2026-12-05T12:00:00.000Z',
  decidedAt: null
};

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

  it('keeps the owner out of the author space', async () => {
    view = await renderAt('/my-plugins');

    expect(window.location.pathname).toBe('/plugins');
  });

  describe('author space', () => {
    beforeEach(() => {
      vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({ data: { plugins: [TAPE_ECHO], submissions: [PROPOSAL] } });
    });

    it.each(['author', 'member'])('lists the plugins of %s at /my-plugins', async (role) => {
      MemberService.getSignedInMember.mockResolvedValue({ data: { ...OWNER, role } });
      view = await renderAt('/my-plugins');

      expect(readTitle(view)).toBe('My plugins');
      expect(view.container.querySelector('.sidebar-badge').textContent).toBe('Author');
    });

    it.each([
      ['/my-plugins/new', 'Propose a plugin'],
      ['/my-plugins/proposals/proposal-1', 'Edit LM Tape Echo']
    ])('opens %s', async (route, title) => {
      MemberService.getSignedInMember.mockResolvedValue({ data: { ...OWNER, role: 'author' } });
      view = await renderAt(route);

      expect(readTitle(view)).toBe(title);
    });

    it('opens the proposal in review of a plugin whose changes are asked again', async () => {
      MemberService.getSignedInMember.mockResolvedValue({ data: { ...OWNER, role: 'author' } });
      view = await renderAt('/my-plugins/lm-tape-echo/changes');

      expect(window.location.pathname).toBe('/my-plugins/proposals/proposal-1');
    });

    it.each(['/plugins', '/plugins/new', '/plugins/gate/edit', '/', '/unknown'])(
      'leads an author from %s to their plugins',
      async (route) => {
        MemberService.getSignedInMember.mockResolvedValue({ data: { ...OWNER, role: 'author' } });
        view = await renderAt(route);

        expect(window.location.pathname).toBe('/my-plugins');
        expect(PedalboardService.getPlugins).not.toHaveBeenCalled();
      }
    );
  });
});
