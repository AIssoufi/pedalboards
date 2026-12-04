// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import DetailsBreadcrumb from '.';

const renderBreadcrumb = props => render(<MemoryRouter><DetailsBreadcrumb {...props} /></MemoryRouter>);
const getTrail = () => screen.getByRole('navigation', { name: 'Breadcrumb' });

it('leads from the catalogue to the plugin through its category', () => {
  renderBreadcrumb({ category: 'Filter', title: 'AutoFilter' });
  const trail = getTrail();

  expect(within(trail).getByRole('link', { name: 'Catalogue' }).getAttribute('href')).toBe('/plugins');
  expect(within(trail).getByRole('link', { name: 'Filter' }).getAttribute('href')).toBe('/plugins?category=Filter');
  expect(within(trail).getByText('AutoFilter').getAttribute('aria-current')).toBe('page');
  expect(within(trail).getAllByRole('listitem')).toHaveLength(3);
});

it('encodes the category of its link', () => {
  renderBreadcrumb({ category: 'Pitch Shifter', title: 'Detune' });

  expect(screen.getByRole('link', { name: 'Pitch Shifter' }).getAttribute('href')).toBe('/plugins?category=Pitch+Shifter');
});

it.each([undefined, '', '   ', 3])('leaves out a category of %j', (category) => {
  renderBreadcrumb({ category, title: 'AutoFilter' });

  expect(within(getTrail()).getAllByRole('link')).toHaveLength(1);
  expect(within(getTrail()).getAllByRole('listitem')).toHaveLength(2);
});

it('hides the slashes from screen readers', () => {
  renderBreadcrumb({ category: 'Filter', title: 'AutoFilter' });

  [...document.querySelectorAll('.details-breadcrumb-separator')].forEach((separator) => {
    expect(separator.getAttribute('aria-hidden')).toBe('true');
  });
});
