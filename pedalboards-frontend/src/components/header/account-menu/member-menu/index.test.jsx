// Dependencies
import {
  act, fireEvent, render, screen, within
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Services
import { ReviewService } from '../../../../services';

// Components
import MemberMenu from '.';

const ADMIN_ORIGIN = 'https://admin.pedalboards.issoufi.fr';
const LEA = { name: 'Léa Martin', email: 'lea@example.com', role: 'member' };
const OWNER = { name: 'Issoufi ADAM', email: 'contact@issoufi.fr', role: 'owner' };

/**
 * Renders the menu inside a router.
 *
 * @param {import('.').MemberMenuProps} [props] - Props of the menu.
 */
const renderMenu = props => render(
  <MemoryRouter>
    <MemberMenu {...props} />
  </MemoryRouter>
);

const getButton = name => screen.getByRole('button', { name: `Account menu of ${name}` });
const getItemNames = () => within(screen.getByRole('menu', { name: 'Account' }))
  .getAllByRole('menuitem')
  .map(item => item.textContent);

afterEach(() => {
  vi.restoreAllMocks();
});

it('shows nothing without a member', () => {
  renderMenu();

  expect(screen.queryByRole('button')).toBeNull();
});

it('names its button after the member and shows their initials, closed at first', () => {
  renderMenu({ member: LEA });

  const button = getButton('Léa Martin');
  expect(button.textContent).toBe('LM');
  expect(button.getAttribute('aria-haspopup')).toBe('menu');
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(button.getAttribute('aria-controls')).toBeNull();
  expect(button.querySelector('.account-avatar').classList.contains('owner')).toBe(false);
});

it('shows the name, the address and the role, then the items of a member and Sign out', () => {
  renderMenu({ member: LEA, adminOrigin: ADMIN_ORIGIN });

  fireEvent.click(getButton('Léa Martin'));

  expect(getButton('Léa Martin').getAttribute('aria-controls')).toBe('account-menu');
  expect(screen.getByText('lea@example.com')).toBeDefined();
  expect(screen.getByText('Member')).toBeDefined();
  expect(getItemNames()).toEqual(['My pedalboards', 'Favourites', 'Account settings', 'Sign out']);
  expect(screen.getByRole('menuitem', { name: 'My pedalboards' }).getAttribute('href')).toBe('/me/boards');
  expect(screen.getByRole('menuitem', { name: 'Account settings' }).getAttribute('href')).toBe('/me/settings');
  expect(screen.getByRole('menuitem', { name: 'Favourites' }).getAttribute('href'))
    .toBe('/plugins?favourites=only');
  expect(screen.getByRole('separator')).toBeDefined();
});

it('gives the owner amber initials, the admin and the review queue with the proposals waiting', async () => {
  const getCounts = vi.spyOn(ReviewService, 'getCounts').mockResolvedValue({ pending: 3, approved: 12 });
  renderMenu({ member: OWNER, adminOrigin: ADMIN_ORIGIN });

  expect(getCounts).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(getButton('Issoufi ADAM'));
  });

  expect(getButton('Issoufi ADAM').querySelector('.account-avatar').classList.contains('owner')).toBe(true);
  expect(screen.getByText('Owner')).toBeDefined();
  expect(getItemNames()).toEqual(['My pedalboards', 'Favourites', 'Admin', 'Review queue3', 'Account settings', 'Sign out']);
  expect(screen.getByRole('menuitem', { name: 'Admin' }).getAttribute('href')).toBe('https://admin.pedalboards.issoufi.fr/plugins');
  expect(screen.getByRole('menuitem', { name: 'Review queue (3 waiting)' }).getAttribute('href'))
    .toBe('https://admin.pedalboards.issoufi.fr/review');
  expect(getCounts).toHaveBeenCalledTimes(1);
});

it('shows the review queue without a count when the API refuses it', async () => {
  vi.spyOn(ReviewService, 'getCounts').mockRejectedValue(Object.assign(new Error('Forbidden'), { status: 403 }));
  renderMenu({ member: OWNER, adminOrigin: ADMIN_ORIGIN });

  await act(async () => {
    fireEvent.click(getButton('Issoufi ADAM'));
  });

  expect(screen.getByRole('menuitem', { name: 'Review queue' }).querySelector('.account-menu-count')).toBeNull();
});

it('never asks the count of the review queue for another role', async () => {
  const getCounts = vi.spyOn(ReviewService, 'getCounts');
  renderMenu({ member: { ...LEA, role: 'author' }, adminOrigin: ADMIN_ORIGIN });

  await act(async () => {
    fireEvent.click(getButton('Léa Martin'));
  });

  expect(getCounts).not.toHaveBeenCalled();
});

it('names the role of a plugin author, and opens their plugins in the admin', () => {
  renderMenu({ member: { ...LEA, role: 'author' }, adminOrigin: ADMIN_ORIGIN });

  fireEvent.click(getButton('Léa Martin'));

  expect(screen.getByText('Plugin author')).toBeDefined();
  expect(getItemNames()).toEqual(['My pedalboards', 'Favourites', 'My plugins', 'Account settings', 'Sign out']);
  expect(screen.getByRole('menuitem', { name: 'My plugins' }).getAttribute('href'))
    .toBe('https://admin.pedalboards.issoufi.fr/my-plugins');
});

it('closes once an item is followed', () => {
  renderMenu({ member: LEA });
  fireEvent.click(getButton('Léa Martin'));

  fireEvent.click(screen.getByRole('menuitem', { name: 'Favourites' }));

  expect(screen.queryByRole('menu')).toBeNull();
});

it('asks to end the session on Sign out', async () => {
  const onSignOut = vi.fn().mockResolvedValue(true);
  renderMenu({ member: LEA, onSignOut });
  fireEvent.click(getButton('Léa Martin'));

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
  });

  expect(onSignOut).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('alert')).toBeNull();
});

it.each([
  ['the session could not end', vi.fn().mockResolvedValue(false)],
  ['no handler is given', undefined]
])('stays open with a message when %s, until it opens again', async (description, onSignOut) => {
  renderMenu({ member: LEA, onSignOut });
  fireEvent.click(getButton('Léa Martin'));

  await act(async () => {
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
  });

  expect(screen.getByRole('alert').textContent).toBe('Could not sign out. Check your connection and try again.');
  expect(screen.getByRole('menu')).toBeDefined();
  fireEvent.click(getButton('Léa Martin'));
  fireEvent.click(getButton('Léa Martin'));
  expect(screen.queryByRole('alert')).toBeNull();
});
