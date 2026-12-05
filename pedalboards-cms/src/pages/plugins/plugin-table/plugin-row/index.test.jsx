// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../../test-utils';

// Components
import PluginRow from '.';

const SITE_URL = 'https://pedalboards.issoufi.fr';

const PLATE_REVERB = {
  _id: 'c-plate-versatile-plate-reverb',
  name: 'C* Plate2x2',
  label: 'Versatile plate reverb',
  brand: 'CAPS',
  categories: ['Reverb', 'Simulator', 'Reverb'],
  thumbnailUrl: 'https://cdn.example/plate.png'
};

// Renders the row in the table and the router that it needs
const renderRow = props => render(
  <MemoryRouter>
    <table>
      <tbody>
        <PluginRow {...props} />
      </tbody>
    </table>
  </MemoryRouter>
);

const readCellTexts = container => Array.from(
  container.querySelectorAll('tr > *'),
  cell => cell.textContent
);

describe('PluginRow', () => {
  it('heads the row with the title of the plugin, its id below', () => {
    renderRow({ plugin: PLATE_REVERB, siteUrl: SITE_URL });

    const rowHeader = screen.getByRole('rowheader');

    expect(rowHeader.textContent).toBe('Versatile plate reverbc-plate-versatile-plate-reverb');
    expect(rowHeader.querySelector('.plugin-row-id').textContent)
      .toBe('c-plate-versatile-plate-reverb');
  });

  it('shows the brand and each category once, as a list', () => {
    const { container } = renderRow({ plugin: PLATE_REVERB, siteUrl: SITE_URL });

    expect(readCellTexts(container)[2]).toBe('CAPS');
    expect(Array.from(container.querySelectorAll('li'), item => item.textContent))
      .toEqual(['Reverb', 'Simulator']);
  });

  it('shows the thumbnail of the plugin, which the title names', () => {
    const { container } = renderRow({ plugin: PLATE_REVERB });
    const picture = container.querySelector('img');

    expect(picture.getAttribute('src')).toBe('https://cdn.example/plate.png');
    expect(picture.getAttribute('alt')).toBe('');
    expect(picture.getAttribute('loading')).toBe('lazy');
  });

  it('draws a pedal for a plugin without a picture', () => {
    const { container } = renderRow({ plugin: { ...PLATE_REVERB, thumbnailUrl: '' } });

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.ghost-pedal').getAttribute('aria-hidden')).toBe('true');
  });

  it('links the title and the edit action to the form of the plugin', () => {
    renderRow({ plugin: PLATE_REVERB });

    const editPath = '/plugins/c-plate-versatile-plate-reverb/edit';

    expect(screen.getByRole('link', { name: 'Versatile plate reverb' }).getAttribute('href'))
      .toBe(editPath);
    expect(screen.getByRole('link', { name: 'Edit Versatile plate reverb' }).getAttribute('href'))
      .toBe(editPath);
  });

  it('opens the page of the plugin on the site in a new tab', () => {
    renderRow({ plugin: PLATE_REVERB, siteUrl: SITE_URL });

    const viewLink = screen.getByRole('link', {
      name: 'View Versatile plate reverb on the site (new tab)'
    });

    expect(viewLink.getAttribute('href'))
      .toBe('https://pedalboards.issoufi.fr/plugin/c-plate-versatile-plate-reverb');
    expect(viewLink.getAttribute('target')).toBe('_blank');
    expect(viewLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(viewLink.getAttribute('title')).toBe('View on the site');
  });

  it('gives the id of the plugin to the delete callback', () => {
    const onDelete = vi.fn();
    renderRow({ plugin: PLATE_REVERB, onDelete });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Versatile plate reverb' }));

    expect(onDelete).toHaveBeenCalledExactlyOnceWith('c-plate-versatile-plate-reverb');
  });

  it.each([undefined, 'delete'])('ignores a click on delete with the callback %p', onDelete => {
    renderRow({ plugin: PLATE_REVERB, onDelete });

    expect(() => fireEvent.click(screen.getByRole('button', { name: /^Delete/ }))).not.toThrow();
  });

  it('falls back on the name, then on a placeholder, for a plugin without a label', () => {
    const { rerender } = renderRow({ plugin: { ...PLATE_REVERB, label: '' } });

    expect(screen.getByRole('rowheader').querySelector('a').textContent).toBe('C* Plate2x2');

    rerender(
      <MemoryRouter>
        <table>
          <tbody>
            <PluginRow plugin={{ _id: 'gate' }} />
          </tbody>
        </table>
      </MemoryRouter>
    );

    expect(screen.getByRole('rowheader').querySelector('a').textContent).toBe('Unnamed plugin');
  });

  it.each([42, '  ', null])('leaves the brand empty for %p', brand => {
    const { container } = renderRow({ plugin: { ...PLATE_REVERB, brand } });

    expect(readCellTexts(container)[2]).toBe('');
  });

  it.each(['Reverb', null, []])('lists no category for %p', categories => {
    const { container } = renderRow({ plugin: { ...PLATE_REVERB, categories } });

    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders a row that links to the list without props', () => {
    const { container } = renderRow({});

    expect(screen.getByRole('link', { name: 'Unnamed plugin' }).getAttribute('href'))
      .toBe('/plugins');
    expect(container.querySelector('.plugin-row-id')).toBeNull();
    expect(container.querySelector('ul')).toBeNull();
    expect(screen.getByRole('link', { name: /^View/ }).getAttribute('href')).toBe('/plugins');
  });
});
