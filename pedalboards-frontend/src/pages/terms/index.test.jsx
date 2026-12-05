// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import Terms from '.';

// The UI writes no em dash
const EM_DASH = String.fromCharCode(0x2014);
// A part of the drafts left for the owner to fill in, such as "[contact address]"
const PLACEHOLDER_PATTERN = /\[[^\]]*\]/;

/** Renders the page inside a router. */
const renderPage = () => render(
  <MemoryRouter>
    <Terms />
  </MemoryRouter>
);

it('titles the tab and the page, whose heading takes the focus of a new route', () => {
  renderPage();

  const heading = screen.getByRole('heading', { level: 1, name: 'Terms of use' });

  expect(document.title).toBe('Terms of use - Pedalboards');
  expect(heading.getAttribute('tabindex')).toBe('-1');
  expect(screen.getByText('The few rules for using Pedalboards and sharing on it.')).toBeDefined();
});

it('lists its seven sections, each linked from the list of the page', () => {
  renderPage();

  const contents = screen.getByRole('navigation', { name: 'On this page' });
  const titles = [
    'Using Pedalboards', 'Your account', 'What you publish', 'Proposing plugins', 'Moderation',
    'No warranty', 'Changes and contact'
  ];

  expect(within(contents).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([
    '#use', '#account', '#publish', '#propose', '#moderation', '#warranty', '#changes'
  ]);
  titles.forEach(title => expect(screen.getByRole('region', { name: title })).toBeDefined());
});

it('names the owner as the moderator', () => {
  renderPage();

  const moderation = screen.getByRole('region', { name: 'Moderation' });

  expect(within(moderation).getByText(/^Issoufi ADAM may refuse a proposal/)).toBeDefined();
});

it('ends with the contact address and the date of the last change', () => {
  renderPage();

  const changes = screen.getByRole('region', { name: 'Changes and contact' });
  const date = within(changes).getByText('5 December 2026');

  expect(within(changes).getByRole('link', { name: 'contact@issoufi.fr' }).getAttribute('href'))
    .toBe('mailto:contact@issoufi.fr');
  expect(date.getAttribute('datetime')).toBe('2026-12-05');
});

it('leaves no placeholder of the drafts and writes no em dash', () => {
  const { container } = renderPage();

  expect(container.textContent).not.toMatch(PLACEHOLDER_PATTERN);
  expect(container.textContent).not.toContain(EM_DASH);
});
