// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { PedalboardService } from '../../../services';

// Utils
import { flushPromises, render } from '../../../test-utils';

// Components
import Sidebar from '.';

const ROUTES = [{ path: '*', element: <Sidebar /> }];

// Renders the side bar on a page, and gives a function that moves it to another page
const renderSidebarAt = path => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  const goTo = nextPath => act(() => router.navigate(nextPath));

  return { ...view, goTo };
};

const readLinks = container => Array.from(
  container.querySelectorAll('nav a'),
  link => ({ text: link.textContent, href: link.getAttribute('href') })
);

const readCurrentLinks = container => Array.from(
  container.querySelectorAll('nav [aria-current="page"]'),
  link => link.textContent
);

const readMenuButton = container => container.querySelector('[aria-controls="admin-menu"]');

const readMenu = container => container.querySelector('#admin-menu');

const pressKey = key => act(() => {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
});

// An answer that never comes, so that the card of the owner keeps checking in the tests that
// do not wait for it
const pendingAnswer = () => new Promise(() => {});

describe('Sidebar', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'getSignedInOwner').mockImplementation(pendingAnswer);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the logo of the admin, linked to the list of the plugins', () => {
    const { container } = renderSidebarAt('/plugins');
    const brand = container.querySelector('.sidebar-brand');

    expect(brand.textContent).toBe('PedalboardsAdmin');
    expect(brand.getAttribute('href')).toBe('/plugins');
  });

  it('links to the pages of the admin and to the site, in a named navigation', () => {
    const { container } = renderSidebarAt('/plugins');

    expect(container.querySelector('nav').getAttribute('aria-label')).toBe('Admin');
    expect(readLinks(container)).toEqual([
      { text: 'Plugins', href: '/plugins' },
      { text: 'Add a plugin', href: '/plugins/new' },
      { text: 'View the site', href: 'http://localhost:3001' }
    ]);
  });

  it.each([
    ['/plugins', ['Plugins']],
    ['/plugins/new', ['Add a plugin']],
    ['/plugins/gate/edit', []]
  ])('marks the link of the page %s as current', (path, currentLinks) => {
    const { container } = renderSidebarAt(path);

    expect(readCurrentLinks(container)).toEqual(currentLinks);
  });

  it('signs out through Cloudflare Access, beside the theme button', () => {
    const { container } = renderSidebarAt('/plugins');
    const signOut = container.querySelector('.sidebar-sign-out');

    expect(signOut.textContent).toBe('Sign out');
    expect(signOut.getAttribute('href')).toBe('/cdn-cgi/access/logout');
    expect(container.querySelector('.sidebar-actions .theme-button')).not.toBeNull();
  });

  it('shows who is signed in above the sign-out link', async () => {
    PedalboardService.getSignedInOwner.mockResolvedValue({ data: { email: 'ada@example.com' } });
    const { container } = renderSidebarAt('/plugins');

    await flushPromises();

    const [ownerCard, actions] = container.querySelector('.sidebar-footer').children;
    expect(ownerCard.textContent).toBe('Aada@example.comOwner');
    expect(actions.className).toBe('sidebar-actions');
  });

  it('hides every icon from screen readers', () => {
    const { container } = renderSidebarAt('/plugins');
    const icons = Array.from(container.querySelectorAll('.line-icon'));

    expect(icons.length).toBeGreaterThan(0);
    expect(icons.every(icon => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  describe('menu on a phone', () => {
    it('starts closed', () => {
      const { container } = renderSidebarAt('/plugins');

      expect(readMenuButton(container).getAttribute('aria-expanded')).toBe('false');
      expect(readMenu(container).getAttribute('data-open')).toBe('false');
    });

    it('opens with its button, then closes with it', () => {
      const { container } = renderSidebarAt('/plugins');
      const menuButton = readMenuButton(container);

      act(() => menuButton.click());

      expect(menuButton.getAttribute('aria-expanded')).toBe('true');
      expect(readMenu(container).getAttribute('data-open')).toBe('true');

      act(() => menuButton.click());

      expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    });

    it('closes when Escape is pressed', () => {
      const { container } = renderSidebarAt('/plugins');
      act(() => readMenuButton(container).click());

      pressKey('Escape');

      expect(readMenuButton(container).getAttribute('aria-expanded')).toBe('false');
    });

    it('stays open when another key is pressed', () => {
      const { container } = renderSidebarAt('/plugins');
      act(() => readMenuButton(container).click());

      pressKey('Enter');

      expect(readMenuButton(container).getAttribute('aria-expanded')).toBe('true');
    });

    it('closes when the page changes, as after a click on one of its links', async () => {
      const view = renderSidebarAt('/plugins');
      act(() => readMenuButton(view.container).click());

      await view.goTo('/plugins/new');

      expect(readMenuButton(view.container).getAttribute('aria-expanded')).toBe('false');
    });

    it('opens again on the new page with one click', async () => {
      const view = renderSidebarAt('/plugins');
      act(() => readMenuButton(view.container).click());
      await view.goTo('/plugins/new');

      act(() => readMenuButton(view.container).click());

      expect(readMenuButton(view.container).getAttribute('aria-expanded')).toBe('true');
    });

    it('stops listening to the keyboard once closed', () => {
      const removeListener = vi.spyOn(document, 'removeEventListener');
      const { container } = renderSidebarAt('/plugins');
      act(() => readMenuButton(container).click());

      act(() => readMenuButton(container).click());

      expect(removeListener).toHaveBeenCalledWith('keydown', expect.any(Function));
      removeListener.mockRestore();
    });
  });
});
