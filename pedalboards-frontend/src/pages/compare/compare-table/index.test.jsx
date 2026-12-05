// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import CompareTable from '.';

const PORT = { name: 'Gain', min: 0, max: 1 };

const ABGATE = {
  _id: 'abgate',
  label: 'abGate',
  brand: 'Antanas',
  author: { name: 'Antanas Bruzas' },
  categories: ['Dynamics', 'Gate'],
  controlPorts: [PORT, PORT],
  version: '1:0.0-10',
  uri: 'http://hippie.lt/lv2/gate'
};
const DISTORTION = {
  _id: 'rkr-distortion',
  label: 'Distortion',
  brand: 'Rakarrack',
  categories: ['Distortion'],
  controlPorts: [PORT, PORT, PORT],
  version: '1:0.0-5',
  uri: 'http://rakarrack.sourceforge.net/effects.html#dist'
};

/**
 * Renders the table in a router, which the links of its columns need.
 *
 * @param {Object} [props] - Props of the table.
 * @returns {HTMLElement} The element that holds the table.
 */
const renderTable = props => render(<MemoryRouter><CompareTable {...props} /></MemoryRouter>).container;

/** Gives the texts of the cells of a row, by the name of the row. */
const rowTexts = name => within(screen.getByRole('rowheader', { name }).closest('tr'))
  .getAllByRole('cell')
  .map(cell => cell.textContent);

it('heads a column per plugin, after the corner of the row names', () => {
  renderTable({ plugins: [ABGATE, DISTORTION] });

  const headers = screen.getAllByRole('columnheader');
  expect(headers.map(header => header.textContent)).toEqual(['Plugin', 'abGate', 'Distortion']);
  expect(within(headers[1]).getByRole('link', { name: 'abGate' }).getAttribute('href')).toBe('/plugin/abgate');
});

it('names a row per field, with a cell per plugin', () => {
  renderTable({ plugins: [ABGATE, DISTORTION] });

  expect(screen.getAllByRole('rowheader').map(header => header.textContent))
    .toEqual(['Brand', 'Author', 'Category', 'Controls', 'Version', 'Identifier']);
  expect(rowTexts('Brand')).toEqual(['Antanas', 'Rakarrack']);
  expect(rowTexts('Category')).toEqual(['Dynamics, Gate', 'Distortion']);
  expect(rowTexts('Version')).toEqual(['v1:0.0-10', 'v1:0.0-5']);
});

it('marks the most controls in amber, and says so to screen readers', () => {
  const container = renderTable({ plugins: [ABGATE, DISTORTION] });

  expect(rowTexts('Controls')).toEqual(['2', '3 (most controls)']);
  expect([...container.querySelectorAll('.is-most')].map(cell => cell.firstChild.textContent)).toEqual(['3']);
});

it('says "Unknown" for a value that a plugin lacks', () => {
  renderTable({ plugins: [ABGATE, DISTORTION] });

  expect(rowTexts('Author')).toEqual(['Antanas Bruzas', 'Unknown']);
});

it('sets the version and the identifier in the monospace font', () => {
  const container = renderTable({ plugins: [ABGATE] });

  expect([...container.querySelectorAll('.compare-table-code')].map(cell => cell.textContent))
    .toEqual(['v1:0.0-10', 'http://hippie.lt/lv2/gate']);
});

it('sits in a box that the keyboard can reach and scroll', () => {
  renderTable({ plugins: [ABGATE] });

  const box = screen.getByRole('region', { name: 'Plugin comparison' });
  expect(box.getAttribute('tabindex')).toBe('0');
  expect(within(box).getByRole('table', { name: 'Plugins side by side' })).toBeDefined();
});

it('gives the number of plugins to its style, which sets its least width', () => {
  renderTable({ plugins: [ABGATE, DISTORTION] });

  expect(screen.getByRole('table').style.getPropertyValue('--compare-columns')).toBe('2');
});

it('removes a plugin from the button of its column', () => {
  const onRemove = vi.fn();
  renderTable({ plugins: [ABGATE, DISTORTION], onRemove });

  fireEvent.click(screen.getByRole('button', { name: 'Remove Distortion from comparison' }));

  expect(onRemove).toHaveBeenCalledWith('rkr-distortion');
});

it.each([
  ['no plugins', undefined],
  ['plugins that are not a list', 'abgate'],
  ['empty entries', [null, undefined]]
])('renders the row names alone for %s', (_case, plugins) => {
  renderTable({ plugins });

  expect(screen.getAllByRole('columnheader')).toHaveLength(1);
  expect(screen.queryAllByRole('cell')).toHaveLength(0);
});

describe('action row', () => {
  it('ends with a board button per plugin, named after it', () => {
    const onBoardToggle = vi.fn();
    renderTable({ plugins: [ABGATE, DISTORTION], boardIds: ['abgate'], onBoardToggle });

    const rowNames = screen.getAllByRole('rowheader').map(header => header.textContent);
    expect(rowNames.at(-1)).toBe('Action');
    expect(screen.getByRole('button', { name: 'On your board, abGate', pressed: true })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Add to board, Distortion', pressed: false }));

    expect(onBoardToggle).toHaveBeenCalledWith('rkr-distortion');
  });

  it('has no action row without a handler', () => {
    renderTable({ plugins: [ABGATE, DISTORTION], onBoardToggle: 'toggle' });

    expect(screen.queryByRole('rowheader', { name: 'Action' })).toBeNull();
  });

  it('reads board ids that are not a list as an empty board', () => {
    renderTable({ plugins: [ABGATE], boardIds: 'abgate', onBoardToggle: vi.fn() });

    expect(screen.getByRole('button', { name: 'Add to board, abGate', pressed: false })).toBeDefined();
  });
});
