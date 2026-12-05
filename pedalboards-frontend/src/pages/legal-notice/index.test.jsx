// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import LegalNotice from '.';

// The UI writes no em dash
const EM_DASH = String.fromCharCode(0x2014);

/** Renders the page inside a router. */
const renderPage = () => render(
  <MemoryRouter>
    <LegalNotice />
  </MemoryRouter>
);

it('titles the tab and the page, whose heading takes the focus of a new route', () => {
  renderPage();

  const heading = screen.getByRole('heading', { level: 1, name: 'Legal notice' });

  expect(document.title).toBe('Legal notice - Pedalboards');
  expect(heading.getAttribute('tabindex')).toBe('-1');
});

it('names the publisher, as a private person, with the published contact address', () => {
  renderPage();

  const publisher = screen.getByRole('region', { name: 'Publisher' });

  expect(within(publisher).getByText(/published by Issoufi ADAM, as a private person/)).toBeDefined();
  expect(within(publisher).getByText(/director of the publication/)).toBeDefined();
  expect(within(publisher).getByRole('link', { name: 'contact@issoufi.fr' }).getAttribute('href'))
    .toBe('mailto:contact@issoufi.fr');
});

it('names the host with its address and phone number', () => {
  renderPage();

  const host = screen.getByRole('region', { name: 'Host' });

  expect(within(host).getByText(/Cloudflare, Inc\., 101 Townsend St, San Francisco/)).toBeDefined();
  expect(within(host).getByRole('link', { name: '+1 650 319 8930' }).getAttribute('href'))
    .toBe('tel:+16503198930');
});

it('links to the source and to the privacy page', () => {
  renderPage();

  expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href'))
    .toBe('https://github.com/AIssoufi/pedalboards');
  expect(screen.getByRole('link', { name: 'Privacy and cookies' }).getAttribute('href'))
    .toBe('/privacy');
});

it('writes no em dash', () => {
  const { container } = renderPage();

  expect(container.textContent).not.toContain(EM_DASH);
});
