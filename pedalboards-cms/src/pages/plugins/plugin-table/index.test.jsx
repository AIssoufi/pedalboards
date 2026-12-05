// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import PluginTable from '.';

const PLUGINS = [
  { _id: 'abgate', name: 'Gate', brand: 'AB' },
  { _id: 'c-autofilter', name: 'C* AutoFilter', label: 'AutoFilter', brand: 'CAPS' }
];

const renderTable = props => render(
  <MemoryRouter>
    <PluginTable {...props} />
  </MemoryRouter>
);

const readRowHeaders = () => screen.queryAllByRole('rowheader').map(
  header => header.querySelector('a').textContent
);

describe('PluginTable', () => {
  it('heads its columns and names itself for screen readers', () => {
    renderTable({ plugins: PLUGINS });

    expect(screen.getByRole('table', { name: 'Plugins' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map(header => header.textContent))
      .toEqual(['Pedal', 'Name', 'Brand', 'Categories', 'Actions']);
  });

  it('shows a row per plugin, in the order of the page', () => {
    renderTable({ plugins: PLUGINS });

    expect(readRowHeaders()).toEqual(['Gate', 'AutoFilter']);
  });

  it('opens the pages of the plugins on the given site', () => {
    renderTable({ plugins: PLUGINS, siteUrl: 'https://site' });

    expect(screen.getByRole('link', { name: 'View Gate on the site (new tab)' })
      .getAttribute('href')).toBe('https://site/plugin/abgate');
  });

  it('gives the plugin to delete', () => {
    const onDelete = vi.fn();
    renderTable({ plugins: PLUGINS, onDelete });

    fireEvent.click(screen.getByRole('button', { name: 'Delete AutoFilter' }));

    expect(onDelete).toHaveBeenCalledExactlyOnceWith(PLUGINS[1]);
  });

  it('shows a row for a plugin without an id', () => {
    renderTable({ plugins: [{ name: 'Gate' }, null] });

    expect(readRowHeaders()).toEqual(['Gate', 'Unnamed plugin']);
  });

  it.each([[[]], ['plugins'], [null]])('shows the head alone for the plugins %p', plugins => {
    renderTable({ plugins });

    expect(screen.getAllByRole('row')).toHaveLength(1);
  });

  it('shows the head alone without props', () => {
    renderTable({});

    expect(screen.getAllByRole('row')).toHaveLength(1);
  });

  it('holds the place of the plugins with skeleton rows while a page without rows loads', () => {
    const { container } = renderTable({ plugins: [], isLoading: true });

    expect(container.querySelectorAll('.skeleton-row')).toHaveLength(5);
    expect(screen.getAllByRole('row')).toHaveLength(1);
  });

  it('keeps the rows of the page while the next one loads, without skeleton', () => {
    const { container } = renderTable({ plugins: PLUGINS, isLoading: true });

    expect(readRowHeaders()).toEqual(['Gate', 'AutoFilter']);
    expect(container.querySelector('.skeleton-row')).toBeNull();
  });

  it.each([false, 'yes', undefined])('shows no skeleton when loading is %p', isLoading => {
    const { container } = renderTable({ plugins: [], isLoading });

    expect(container.querySelector('.skeleton-row')).toBeNull();
  });
});
