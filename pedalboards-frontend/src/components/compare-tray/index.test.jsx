// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import CompareTray from '.';

const ITEMS = [{ id: 'abgate', label: 'abGate' }, { id: 'rkr-distortion', label: 'Distortion' }];

/**
 * Renders the tray in a router, which its link needs.
 *
 * @param {Object} [props] - Props of the tray.
 */
const renderTray = props => render(<MemoryRouter><CompareTray {...props} /></MemoryRouter>);

it('counts and names the plugins of the selection in a region', () => {
  renderTray({ items: ITEMS });

  const tray = screen.getByRole('region', { name: 'Compare selection' });
  expect(tray.querySelector('p').textContent).toBe('2 selected abGate, Distortion');
  expect(tray.querySelector('strong').textContent).toBe('2 selected');
});

it('links to the compare page of the plugins, which can be shared', () => {
  renderTray({ items: ITEMS });

  expect(screen.getByRole('link', { name: 'Compare side by side' }).getAttribute('href')).toBe('/compare?ids=abgate,rkr-distortion');
});

it('empties the selection from "Clear"', () => {
  const onClear = vi.fn();
  renderTray({ items: ITEMS, onClear });

  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

  expect(onClear).toHaveBeenCalledTimes(1);
});

it('leaves out a plugin without a name', () => {
  renderTray({ items: [...ITEMS, { id: 'x', label: ' ' }, null] });

  expect(screen.getByRole('region').querySelector('p').textContent).toBe('2 selected abGate, Distortion');
});

it.each([
  ['an empty selection', []],
  ['plugins without a name', [{ id: 'x' }]],
  ['a selection that is not a list', 'abgate'],
  ['no selection', undefined]
])('renders nothing for %s', (_case, items) => {
  const { container } = renderTray({ items });

  expect(container.innerHTML).toBe('');
});

it('takes a click on "Clear" without a callback', () => {
  renderTray({ items: ITEMS });

  expect(() => fireEvent.click(screen.getByRole('button', { name: 'Clear' }))).not.toThrow();
});
