// Dependencies
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

// Components
import NotFound from '.';

let router;

/**
 * Renders the page in a router started at a URL, beside a stand-in of the catalogue.
 *
 * @param {string} url - URL the router starts at, such as '/unknown'.
 */
const renderAt = (url) => {
  router = createMemoryRouter(
    [
      { path: '/plugins', element: <p>Catalogue</p> },
      { path: '*', element: <NotFound /> }
    ],
    { initialEntries: [url] }
  );
  render(<RouterProvider router={router} />);
};

// Location the router shows
const readLocation = () => router.state.location;

const getSearchField = () => screen.getByRole('searchbox', { name: 'Search plugins' });

it('titles the tab and the page, whose heading takes the focus of a new route', () => {
  renderAt('/unknown');
  const heading = screen.getByRole('heading', { level: 1, name: 'This page isn\'t plugged in.' });

  expect(document.title).toBe('Page not found - Pedalboards');
  expect(heading.getAttribute('tabindex')).toBe('-1');
  expect(screen.getByText('Error 404')).toBeDefined();
});

it('asks search engines not to index it', () => {
  renderAt('/unknown');

  expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
});

it('names the path of an unknown plugin, which may have left the library', () => {
  renderAt('/plugin/big%20muff');

  expect(screen.getByText('/plugin/big muff').tagName).toBe('CODE');
  expect(screen.getByText(/The link may be broken, or the plugin left the library\./)).toBeDefined();
});

it('says that another page may have moved', () => {
  renderAt('/some/page');

  expect(screen.getByText('/some/page')).toBeDefined();
  expect(screen.getByText(/The link may be broken, or the page moved\./)).toBeDefined();
});

it('searches the text in the catalogue', async () => {
  renderAt('/unknown');

  getSearchField().value = '  fuzz ';
  await act(() => fireEvent.submit(screen.getByRole('search', { name: 'Search plugins' })));

  expect(readLocation().pathname).toBe('/plugins');
  expect(readLocation().search).toBe('?q=fuzz');
});

it('opens the whole catalogue for a blank search', async () => {
  renderAt('/unknown');

  await act(() => fireEvent.click(screen.getByRole('button', { name: 'Search' })));

  expect(readLocation().pathname).toBe('/plugins');
  expect(readLocation().search).toBe('');
});

it('keeps the search within the limit of the API', () => {
  renderAt('/unknown');

  expect(getSearchField().getAttribute('maxlength')).toBe('48');
});

it('links back to the catalogue', async () => {
  renderAt('/unknown');

  await act(() => fireEvent.click(screen.getByRole('link', { name: 'Back to the catalogue' })));

  expect(readLocation().pathname).toBe('/plugins');
});

it('links to the pedalboard, after the catalogue', async () => {
  renderAt('/unknown');

  const links = [...document.querySelectorAll('.not-found-links a')].map(link => link.textContent);
  expect(links).toEqual(['Back to the catalogue', 'Open my pedalboard']);

  await act(() => fireEvent.click(screen.getByRole('link', { name: 'Open my pedalboard' })));

  expect(readLocation().pathname).toBe('/board');
});
