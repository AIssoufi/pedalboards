// Dependencies
import { render, screen, within } from '@testing-library/react';

// Components
import LegalPage from '.';

const SECTIONS = [
  { id: 'who', title: 'Who we are', content: <p>A personal project.</p> },
  { id: 'why', title: 'Why', content: <p>To run the site.</p> }
];

it('titles the tab and the page under the legal eyebrow, with its focusable heading', () => {
  render(<LegalPage title="Terms of use" lede="The few rules." sections={SECTIONS} />);

  const heading = screen.getByRole('heading', { level: 1, name: 'Terms of use' });

  expect(document.title).toBe('Terms of use - Pedalboards');
  expect(heading.getAttribute('tabindex')).toBe('-1');
  expect(screen.getByText('Legal')).toBeDefined();
  expect(screen.getByText('The few rules.')).toBeDefined();
});

it('links each section from the list of the page, by its anchor', () => {
  render(<LegalPage title="Terms of use" sections={SECTIONS} />);

  const contents = screen.getByRole('navigation', { name: 'On this page' });

  expect(within(contents).getAllByRole('link').map(link => [link.textContent, link.getAttribute('href')]))
    .toEqual([['Who we are', '#who'], ['Why', '#why']]);
});

it('names each section by its heading, and shows its content', () => {
  render(<LegalPage title="Terms of use" sections={SECTIONS} />);

  const section = screen.getByRole('region', { name: 'Who we are' });

  expect(section.id).toBe('who');
  expect(within(section).getByRole('heading', { level: 2, name: 'Who we are' })).toBeDefined();
  expect(within(section).getByText('A personal project.')).toBeDefined();
});

it('leaves out the sections without an anchor or a title', () => {
  const sections = [...SECTIONS, { title: 'No anchor' }, { id: 'untitled' }, null];

  render(<LegalPage title="Terms of use" sections={sections} />);

  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2);
  expect(screen.queryByText('No anchor')).toBeNull();
});

it('renders the bare layout when given no props, with the title of the site alone', () => {
  render(<LegalPage />);

  expect(document.title).toBe('Pedalboards');
  expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
  expect(screen.queryAllByRole('region')).toHaveLength(0);
  expect(screen.queryByText('The few rules.')).toBeNull();
});

it('treats a value that is not a list of sections as none', () => {
  render(<LegalPage title="Terms of use" sections="who" />);

  expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
});
