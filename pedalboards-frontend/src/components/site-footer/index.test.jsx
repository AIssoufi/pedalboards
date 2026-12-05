// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SiteFooter from '.';

/** Renders the footer inside a router. */
const renderFooter = () => render(
  <MemoryRouter>
    <SiteFooter />
  </MemoryRouter>
);

it('credits the owner, with a link to their site', () => {
  renderFooter();

  const owner = screen.getByRole('link', { name: 'Issoufi ADAM' });

  expect(screen.getByText(/Pedalboards, made by/)).toBeDefined();
  expect(owner.getAttribute('href')).toBe('https://issoufi.fr/');
});

it('links to the legal pages and the source, in its own navigation', () => {
  renderFooter();

  const nav = screen.getByRole('navigation', { name: 'Footer' });
  const links = within(nav).getAllByRole('link');

  expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
    ['Privacy and cookies', '/privacy'],
    ['Terms of use', '/terms'],
    ['Legal notice', '/legal'],
    ['Source on GitHub', 'https://github.com/AIssoufi/pedalboards']
  ]);
});

it('hides the GitHub mark from assistive technologies', () => {
  const { container } = renderFooter();

  expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
});

it('links to no cookie settings, since the site asks no consent', () => {
  renderFooter();

  expect(screen.queryByRole('link', { name: /cookie settings/i })).toBeNull();
});
