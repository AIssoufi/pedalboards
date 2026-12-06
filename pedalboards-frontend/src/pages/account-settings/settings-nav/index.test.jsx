// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import SettingsNav from '.';

const SECTIONS = [{ id: 'profile', title: 'Profile' }, { id: 'your-data', title: 'Your data' }];

it('links to each section, the current one marked', () => {
  render(<SettingsNav label="Your account" sections={SECTIONS} activeId="your-data" />);

  const nav = screen.getByRole('navigation', { name: 'Your account' });
  const links = screen.getAllByRole('link');

  expect(nav).toBeDefined();
  expect(links.map(link => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')])).toEqual([
    ['Profile', '#profile', null],
    ['Your data', '#your-data', 'true']
  ]);
});

it('marks no section for an unknown id', () => {
  render(<SettingsNav label="Your account" sections={SECTIONS} activeId="nothing" />);

  expect(screen.getAllByRole('link').some(link => link.hasAttribute('aria-current'))).toBe(false);
});

it('renders an empty list without props', () => {
  const { container } = render(<SettingsNav />);

  expect(container.querySelector('nav').hasAttribute('aria-label')).toBe(false);
  expect(screen.queryAllByRole('link')).toEqual([]);
});
