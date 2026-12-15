// Dependencies
import {
  act, fireEvent, render, screen, within
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Redux
import setupStore from '../../redux/store';

// Constants
import { MENU_PANEL_ID } from './constants';

const CMS_URL = 'http://localhost:3002';
const CATALOGUE_LABEL = 'Catalogue';
const COMPARE_LABEL = 'Compare';
const BOARD_LABEL = 'My pedalboard';
const MENU_LABEL = 'Menu';

const SIGNED_OUT = { status: 'signedOut', member: null };

/**
 * Renders the header in a router and a store, with the given CMS address. The header reads the
 * address when its module loads, so its module loads again after the address changes.
 *
 * @param {Object} [params]
 * @param {string} [params.cmsUrl] - Value of `VITE_BACKEND`. @default ''
 * @param {string} [params.url] - URL the router starts at. @default '/plugins'
 * @param {string[]} [params.boardIds] - Plugins of the board, which the badge counts. @default []
 * @param {Object} [params.account] - Session of the visitor, signed out by default.
 * @returns {Promise<import('react-router').DataRouter>} The router, to change the page.
 */
const renderHeader = async ({
  cmsUrl = '', url = '/plugins', boardIds = [], account = SIGNED_OUT
} = {}) => {
  vi.stubEnv('VITE_BACKEND', cmsUrl);
  vi.resetModules();
  const { default: Header } = await import('./index');
  const router = createMemoryRouter([{ path: '*', element: <Header /> }], { initialEntries: [url] });

  const store = setupStore({
    preloadedState: {
      account,
      board: { name: 'Rig', pedals: boardIds.map(id => ({ id, isOn: true })) }
    }
  });

  render(<Provider store={store}><RouterProvider router={router} /></Provider>);
  return router;
};

const getMenuButton = () => screen.getByRole('button', { name: MENU_LABEL });
const getMenuPanel = () => document.getElementById(MENU_PANEL_ID);
const isMenuOpen = () => getMenuButton().getAttribute('aria-expanded') === 'true'
  && getMenuPanel().classList.contains('open');

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('links', () => {
  it('leads the logo to the catalogue', async () => {
    await renderHeader();

    expect(screen.getByRole('link', { name: 'Pedalboards' }).getAttribute('href')).toBe('/plugins');
  });

  it('shows the mark of the logo right before the name, hidden from screen readers', async () => {
    await renderHeader();

    const logo = screen.getByRole('link', { name: 'Pedalboards' });
    const mark = logo.firstChild;
    expect(mark.tagName.toLowerCase()).toBe('svg');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.getAttribute('width')).toBe('28');
    expect(mark.nextSibling.textContent).toBe('Pedalboards');
    expect(logo.textContent).toBe('Pedalboards');
    expect(logo.querySelector('.site-logo-led')).toBeNull();
  });

  it('lists the catalogue, the pedalboard, then the compare page, in the main navigation', async () => {
    await renderHeader();

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link').map(link => link.textContent)).toEqual([CATALOGUE_LABEL, BOARD_LABEL, COMPARE_LABEL]);
    expect(within(nav).getByRole('link', { name: BOARD_LABEL }).getAttribute('href')).toBe('/board');
    expect(within(nav).getByRole('link', { name: CATALOGUE_LABEL }).getAttribute('href')).toBe('/plugins');
    expect(within(nav).getByRole('link', { name: COMPARE_LABEL }).getAttribute('href')).toBe('/compare');
  });

  it.each([
    ['the compare page', '/compare', 'page'],
    ['a shared comparison', '/compare?ids=abgate', 'page'],
    ['the catalogue', '/plugins', null]
  ])('marks the compare page as current on %s', async (description, url, current) => {
    await renderHeader({ url });

    expect(screen.getByRole('link', { name: COMPARE_LABEL }).getAttribute('aria-current')).toBe(current);
  });

  it.each([
    ['the pedalboard', '/board', 'page'],
    ['a shared pedalboard', '/board?chain=abgate', 'page'],
    ['the catalogue', '/plugins', null]
  ])('marks the pedalboard as current on %s', async (description, url, current) => {
    await renderHeader({ url });

    expect(screen.getByRole('link', { name: BOARD_LABEL }).getAttribute('aria-current')).toBe(current);
  });

  it('counts the pedals of the board in a badge, which its name reads', async () => {
    await renderHeader({ boardIds: ['abgate', 'c-autofilter', 'rkr-distortion'] });

    const link = screen.getByRole('link', { name: `${BOARD_LABEL} (3 pedals)` });
    expect(link.textContent).toBe(`${BOARD_LABEL}3`);
    expect(link.querySelector('.nav-item-badge').getAttribute('aria-hidden')).toBe('true');
  });

  it('shows no badge for an empty board', async () => {
    await renderHeader();

    expect(screen.getByRole('link', { name: BOARD_LABEL }).querySelector('.nav-item-badge')).toBeNull();
  });

  it.each([
    ['the catalogue', '/plugins?brand=MDA', 'page'],
    ['the page of a plugin', '/plugin/2', 'true'],
    ['an unknown page', '/pluginsx', null]
  ])('marks the catalogue as current on %s', async (description, url, current) => {
    await renderHeader({ url });

    expect(screen.getByRole('link', { name: CATALOGUE_LABEL }).getAttribute('aria-current')).toBe(current);
  });

  it('leaves the repository and the admin to the footer and to the menu of the owner', async () => {
    await renderHeader({ cmsUrl: CMS_URL });

    expect(screen.queryByRole('link', { name: /GitHub|Admin/ })).toBeNull();
  });
});

describe('account', () => {
  it('offers a visitor who is signed out to sign in, and come back to the page shown', async () => {
    await renderHeader({ url: '/compare?ids=abgate' });

    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href'))
      .toBe('/signin?next=%2Fcompare%3Fids%3Dabgate');
  });

  it('opens the admin of the CMS from the menu of the owner', async () => {
    await renderHeader({
      cmsUrl: CMS_URL,
      account: { status: 'signedIn', member: { name: 'Issoufi ADAM', email: 'contact@issoufi.fr', role: 'owner' } }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Account menu of Issoufi ADAM' }));

    expect(screen.getByRole('menuitem', { name: 'Admin' }).getAttribute('href')).toBe(`${CMS_URL}/plugins`);
  });

  it('leaves the admin out of the menu of the owner when the CMS has no address', async () => {
    await renderHeader({
      account: { status: 'signedIn', member: { name: 'Issoufi ADAM', email: 'contact@issoufi.fr', role: 'owner' } }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Account menu of Issoufi ADAM' }));

    expect(screen.queryByRole('menuitem', { name: 'Admin' })).toBeNull();
  });
});

describe('menu of small screens', () => {
  it('starts closed, and its button controls the panel of the links', async () => {
    await renderHeader();

    expect(getMenuButton().getAttribute('aria-controls')).toBe(MENU_PANEL_ID);
    expect(getMenuButton().getAttribute('type')).toBe('button');
    expect(isMenuOpen()).toBe(false);
  });

  it('holds the navigation, not the theme button nor the account, which stay in the bar', async () => {
    await renderHeader();

    const panel = getMenuPanel();
    expect(within(panel).getByRole('navigation', { name: 'Main' })).toBeDefined();
    expect(within(panel).queryByRole('button', { name: /Switch to/ })).toBeNull();
    expect(within(panel).queryByRole('link', { name: 'Sign in' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeDefined();
  });

  it('opens and closes with its button', async () => {
    await renderHeader();

    fireEvent.click(getMenuButton());
    expect(isMenuOpen()).toBe(true);

    fireEvent.click(getMenuButton());
    expect(isMenuOpen()).toBe(false);
  });

  it('closes on Escape and gives the focus back to its button', async () => {
    await renderHeader();
    fireEvent.click(getMenuButton());
    screen.getByRole('link', { name: CATALOGUE_LABEL }).focus();

    fireEvent.keyDown(document.activeElement, { key: 'Escape' });

    expect(isMenuOpen()).toBe(false);
    expect(document.activeElement).toBe(getMenuButton());
  });

  it('ignores the other keys', async () => {
    await renderHeader();
    fireEvent.click(getMenuButton());

    fireEvent.keyDown(document, { key: 'Enter' });

    expect(isMenuOpen()).toBe(true);
  });

  it('closes once a link of the panel is followed, even to the page shown', async () => {
    await renderHeader({ url: '/plugins' });
    fireEvent.click(getMenuButton());

    fireEvent.click(screen.getByRole('link', { name: CATALOGUE_LABEL }));

    expect(isMenuOpen()).toBe(false);
  });

  it('stays open on a click of the panel outside its links', async () => {
    await renderHeader();
    fireEvent.click(getMenuButton());

    fireEvent.click(screen.getByRole('navigation', { name: 'Main' }));

    expect(isMenuOpen()).toBe(true);
  });

  it('closes when another page is reached by other means, such as the Back button', async () => {
    const router = await renderHeader({ url: '/plugin/2' });
    fireEvent.click(getMenuButton());

    await act(() => router.navigate('/plugins'));

    expect(isMenuOpen()).toBe(false);
  });
});
