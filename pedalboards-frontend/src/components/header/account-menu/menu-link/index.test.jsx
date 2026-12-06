// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import MenuLink from '.';

/**
 * Renders the item inside a router.
 *
 * @param {import('.').MenuLinkProps} [props] - Props of the item.
 */
const renderLink = props => render(
  <MemoryRouter>
    <MenuLink {...props} />
  </MemoryRouter>
);

it('opens a page of the site as an item of the menu, out of the tab order', () => {
  renderLink({ label: 'Favourites', iconPath: 'M1 1', to: '/plugins?favourites=only' });

  const item = screen.getByRole('menuitem', { name: 'Favourites' });
  expect(item.getAttribute('href')).toBe('/plugins?favourites=only');
  expect(item.getAttribute('tabindex')).toBe('-1');
  expect(item.querySelector('svg')).not.toBeNull();
});

it('opens another site in the same tab', () => {
  renderLink({ label: 'Admin', href: 'https://admin.example/plugins' });

  const item = screen.getByRole('menuitem', { name: 'Admin' });
  expect(item.getAttribute('href')).toBe('https://admin.example/plugins');
  expect(item.getAttribute('target')).toBeNull();
});

it('shows a count in a badge, which its name reads', () => {
  renderLink({ label: 'Review queue', href: 'https://admin.example/review', count: 3 });

  const item = screen.getByRole('menuitem', { name: 'Review queue (3 waiting)' });
  const badge = item.querySelector('.account-menu-count');
  expect(badge.textContent).toBe('3');
  expect(badge.getAttribute('aria-hidden')).toBe('true');
});

it('shows 99+ past 99 waiting', () => {
  renderLink({ label: 'Review queue', href: 'https://admin.example/review', count: 120 });

  expect(screen.getByRole('menuitem', { name: 'Review queue (99+ waiting)' }).textContent).toBe('Review queue99+');
});

it.each([0, -1, 2.5, '3', null])('shows no badge for the count %j', (count) => {
  renderLink({ label: 'Review queue', to: '/review', count });

  const item = screen.getByRole('menuitem', { name: 'Review queue' });
  expect(item.querySelector('.account-menu-count')).toBeNull();
  expect(item.getAttribute('aria-label')).toBeNull();
});

it('tells the menu when it is followed', () => {
  const onSelect = vi.fn();
  renderLink({ label: 'Favourites', to: '/plugins', onSelect });

  fireEvent.click(screen.getByRole('menuitem', { name: 'Favourites' }));

  expect(onSelect).toHaveBeenCalledTimes(1);
});

it.each([
  ['no props', undefined],
  ['an empty address', { label: 'Admin', href: '' }]
])('shows nothing with %s', (description, props) => {
  renderLink(props);

  expect(screen.queryByRole('menuitem')).toBeNull();
});

it('is followed without a handler', () => {
  renderLink({ label: 'Admin', href: 'https://admin.example/' });

  expect(() => fireEvent.click(screen.getByRole('menuitem', { name: 'Admin' }))).not.toThrow();
});
