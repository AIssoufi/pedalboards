// Dependencies
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import NavItem from '.';

/**
 * Renders a link of the navigation in a router.
 *
 * @param {Object} params
 * @param {string} [params.url] - URL the router starts at. @default '/plugins'
 * @param {import('.').NavItemProps} [params.props] - Props of the link.
 * @returns {HTMLAnchorElement} The link.
 */
const renderNavItem = ({ url = '/plugins', props = {} } = {}) => {
  render(<MemoryRouter initialEntries={[url]}><NavItem {...props} /></MemoryRouter>);
  return screen.getByRole('link');
};

const BOARD_PROPS = { to: '/pedalboard', label: 'My pedalboard', countLabel: 'pedals' };

it('leads to its page with its label', () => {
  const link = renderNavItem({ props: { to: '/compare', label: 'Compare' } });

  expect(link.getAttribute('href')).toBe('/compare');
  expect(link.textContent).toBe('Compare');
});

it('marks its page as the current one, and highlights it', () => {
  const link = renderNavItem({ url: '/compare', props: { to: '/compare', label: 'Compare' } });

  expect(link.getAttribute('aria-current')).toBe('page');
  expect(link.classList.contains('active')).toBe(true);
});

it('marks the other pages of its section as current, and highlights them', () => {
  const link = renderNavItem({
    url: '/plugin/2',
    props: { to: '/plugins', label: 'Catalogue', sectionPaths: ['/plugins', '/plugin'] }
  });

  expect(link.getAttribute('aria-current')).toBe('true');
  expect(link.classList.contains('active')).toBe(true);
});

it('leaves a link of another page unmarked', () => {
  const link = renderNavItem({ url: '/plugins', props: { to: '/compare', label: 'Compare' } });

  expect(link.getAttribute('aria-current')).toBeNull();
  expect(link.classList.contains('active')).toBe(false);
});

it('shows its count in a badge, and tells screen readers what it counts', () => {
  const link = renderNavItem({ props: { ...BOARD_PROPS, count: 2 } });

  expect(link.querySelector('.nav-item-badge').textContent).toBe('2');
  expect(link.querySelector('.nav-item-badge').getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('link', { name: 'My pedalboard (2 pedals)' })).toBe(link);
});

it('caps the badge past 99', () => {
  const link = renderNavItem({ props: { ...BOARD_PROPS, count: 120 } });

  expect(link.querySelector('.nav-item-badge').textContent).toBe('99+');
  expect(screen.getByRole('link', { name: 'My pedalboard (99+ pedals)' })).toBe(link);
});

it('reads the count alone without what it counts', () => {
  renderNavItem({ props: { to: '/pedalboard', label: 'My pedalboard', count: 3 } });

  expect(screen.getByRole('link', { name: 'My pedalboard (3)' })).toBeDefined();
});

it.each([0, -2, 1.5, undefined, null, '4'])('leaves the badge out for a count of %s', count => {
  const link = renderNavItem({ props: { ...BOARD_PROPS, count } });

  expect(link.querySelector('.nav-item-badge')).toBeNull();
  expect(link.textContent).toBe('My pedalboard');
});

it('renders without props, as a link home', () => {
  const link = renderNavItem({ url: '/plugins' });

  expect(link.getAttribute('href')).toBe('/');
  expect(link.getAttribute('aria-current')).toBeNull();
});
