// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import Privacy from '.';

// The UI writes no em dash
const EM_DASH = String.fromCharCode(0x2014);
// A part of the drafts left for the owner to fill in, such as "[contact address]"
const PLACEHOLDER_PATTERN = /\[[^\]]*\]/;

/** Renders the page inside a router. */
const renderPage = () => render(
  <MemoryRouter>
    <Privacy />
  </MemoryRouter>
);

it('titles the tab and the page, whose heading takes the focus of a new route', () => {
  renderPage();

  const heading = screen.getByRole('heading', { level: 1, name: 'Privacy and cookies' });

  expect(document.title).toBe('Privacy and cookies - Pedalboards');
  expect(heading.getAttribute('tabindex')).toBe('-1');
});

it('dates the last change, for the reader and the machine', () => {
  renderPage();

  const date = screen.getByText('24 December 2026');

  expect(date.tagName).toBe('TIME');
  expect(date.getAttribute('datetime')).toBe('2026-12-24');
});

it('says that the display name comes from the GitHub or Google account, and no picture', () => {
  renderPage();

  const keptData = screen.getByText(/^With an account:/).textContent;

  expect(keptData).toContain('the display name of the account you sign in with (GitHub or Google)');
  expect(keptData).not.toMatch(/picture/i);
});

it('lists its seven sections, each linked from the list of the page', () => {
  renderPage();

  const contents = screen.getByRole('navigation', { name: 'On this page' });
  const titles = [
    'Who we are', 'What we keep', 'Why', 'Who else sees it', 'Cookies and storage', 'How long',
    'Your rights'
  ];

  expect(within(contents).getAllByRole('link').map(link => link.textContent)).toEqual(titles);
  titles.forEach(title => expect(screen.getByRole('region', { name: title })).toBeDefined());
});

it('names the reason of a suspension or of a hidden board among the data kept, until it is lifted', () => {
  renderPage();

  expect(screen.getByRole('region', { name: 'What we keep' }).textContent)
    .toContain('If the owner suspends your account or hides one of your public boards, we keep their reason until they lift it.');
});

it('names the login of each GitHub or Google account among the data kept', () => {
  renderPage();

  const kept = screen.getByRole('region', { name: 'What we keep' });

  expect(kept.textContent).toContain(
    'the login of each GitHub or Google account you connect (your GitHub username or your Google address)'
  );
});

it('sends the member to their account settings to use their rights', () => {
  renderPage();

  const rights = screen.getByRole('region', { name: 'Your rights' });

  expect(within(rights).getByRole('link', { name: 'your account settings' }).getAttribute('href')).toBe('/me/settings');
  expect(rights.textContent).toContain('delete your data from your account settings, or ask us by email');
});

it('names the owner and gives the published contact address', () => {
  renderPage();

  const contactLinks = screen.getAllByRole('link', { name: 'contact@issoufi.fr' });

  expect(screen.getByText(/a personal project run by Issoufi ADAM/)).toBeDefined();
  expect(contactLinks.map(link => link.getAttribute('href'))).toEqual([
    'mailto:contact@issoufi.fr', 'mailto:contact@issoufi.fr'
  ]);
});

it('names the providers and the authority to complain to', () => {
  renderPage();

  const share = screen.getByRole('region', { name: 'Who else sees it' });
  const addendum = within(share).getByRole('link', { name: 'Turnstile Privacy Addendum' });

  expect(within(share).getByText(/Resend sends the emails of your account: the sign-in links, the decisions on your proposals/))
    .toBeDefined();
  expect(share.textContent).toContain('the suspension of the account and its restoration, the hiding of a public board and its return');
  expect(addendum.getAttribute('href'))
    .toBe('https://www.cloudflare.com/turnstile-privacy-policy/');
  expect(screen.getByRole('link', { name: 'cnil.fr' }).getAttribute('href')).toBe('https://www.cnil.fr/');
});

it('gives each duration, and asks no consent for audience measurement', () => {
  renderPage();

  const keep = screen.getByRole('region', { name: 'How long' });

  expect(within(keep).getByText(/30 days after your last visit/)).toBeDefined();
  expect(within(keep).getByText(/stay in the catalogue, credited to a former member/)).toBeDefined();
  expect(within(keep).getByText(/A last email confirms the deletion/)).toBeDefined();
  expect(within(keep).getByText(/our email provider keeps the emails it sends 30 days/)).toBeDefined();
  expect(within(keep).getByText(/Technical logs are kept 7 days/)).toBeDefined();
  expect(screen.getByRole('table')).toBeDefined();
  expect(screen.queryByText(/cookie settings|only if you agree/i)).toBeNull();
});

it('leaves no placeholder of the drafts and writes no em dash', () => {
  const { container } = renderPage();

  expect(container.textContent).not.toMatch(PLACEHOLDER_PATTERN);
  expect(container.textContent).not.toContain(EM_DASH);
});
