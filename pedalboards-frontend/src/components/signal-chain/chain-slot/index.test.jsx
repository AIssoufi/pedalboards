// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import ChainSlot from '.';

// Constants
import { MOVE_OFFSETS, REMOVE_BUTTON_CLASS } from './constants';

const AUTOFILTER = {
  _id: 'c-autofilter',
  label: 'AutoFilter',
  brand: 'CAPS',
  screenshotUrl: '/autofilter.png',
  imageWidth: 200,
  imageHeight: 260
};
const SLOT = { id: 'c-autofilter', isOn: true, plugin: AUTOFILTER };

/**
 * Renders a slot in its list, with spies for its handlers.
 *
 * @param {Object} [props] - Props of the slot, over a middle slot of three that is on, and the
 *   `wrapper` of the render, such as a router for a linked pedal.
 * @returns {Object} The spies, by handler.
 */
const renderSlot = ({ wrapper, ...props } = {}) => {
  const handlers = { onSelect: vi.fn(), onToggleBypass: vi.fn(), onMove: vi.fn(), onRemove: vi.fn() };
  render(<ul><ChainSlot slot={SLOT} index={1} count={3} {...handlers} {...props} /></ul>, { wrapper });
  return handlers;
};

describe('ChainSlot', () => {
  it('shows its place, its state, the picture and the name of the pedal', () => {
    renderSlot();

    const slot = screen.getByRole('listitem');
    expect(slot.textContent).toContain('02');
    expect(screen.getByRole('button', { name: 'AutoFilter on, click to bypass' }).textContent).toBe('ON');
    const picture = slot.querySelector('img');
    expect(picture.getAttribute('src')).toBe('/autofilter.png');
    expect(picture.getAttribute('alt')).toBe('');
    expect(picture.getAttribute('width')).toBe('200');
    expect(screen.getByRole('button', { name: 'AutoFilter', pressed: false })).toBeDefined();
  });

  it('dims a bypassed pedal, and offers to turn it on', () => {
    const { onToggleBypass } = renderSlot({ slot: { ...SLOT, isOn: false } });

    expect(screen.getByRole('listitem').classList.contains('chain-slot-bypassed')).toBe(true);
    const state = screen.getByRole('button', { name: 'AutoFilter bypassed, click to turn on' });
    expect(state.textContent).toBe('BYPASS');

    fireEvent.click(state);

    expect(onToggleBypass).toHaveBeenCalledWith('c-autofilter');
  });

  it('dims the cable before it after a bypassed pedal', () => {
    renderSlot({ isAfterBypass: true });

    expect(screen.getByRole('listitem').classList.contains('chain-slot-after-bypass')).toBe(true);
  });

  it('is selected by a click on its pedal', () => {
    const { onSelect } = renderSlot();

    fireEvent.click(screen.getByRole('button', { name: 'AutoFilter' }));

    expect(onSelect).toHaveBeenCalledWith('c-autofilter');
  });

  it('marks the selected pedal', () => {
    renderSlot({ isSelected: true });

    expect(screen.getByRole('button', { name: 'AutoFilter', pressed: true })).toBeDefined();
    expect(screen.getByRole('listitem').classList.contains('chain-slot-selected')).toBe(true);
  });

  it('moves the pedal earlier and later', () => {
    const { onMove } = renderSlot();

    fireEvent.click(screen.getByRole('button', { name: 'Move AutoFilter earlier' }));
    fireEvent.click(screen.getByRole('button', { name: 'Move AutoFilter later' }));

    expect(onMove.mock.calls).toEqual([
      [{ id: 'c-autofilter', offset: MOVE_OFFSETS.EARLIER }],
      [{ id: 'c-autofilter', offset: MOVE_OFFSETS.LATER }]
    ]);
  });

  it.each([
    ['first', 0, 'earlier'],
    ['last', 2, 'later']
  ])('cannot move the %s pedal past the end, but keeps its button for the keyboard', (description, index, direction) => {
    const { onMove } = renderSlot({ index });

    const button = screen.getByRole('button', { name: `Move AutoFilter ${direction}` });
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);

    fireEvent.click(button);

    expect(onMove).not.toHaveBeenCalled();
  });

  it('takes the pedal out', () => {
    const { onRemove } = renderSlot();

    const button = screen.getByRole('button', { name: 'Remove AutoFilter' });
    expect(button.classList.contains(REMOVE_BUTTON_CLASS)).toBe(true);

    fireEvent.click(button);

    expect(onRemove).toHaveBeenCalledWith('c-autofilter');
  });

  it('only shows a shared pedal, with its state as text', () => {
    renderSlot({ isReadOnly: true, slot: { ...SLOT, isOn: false } });

    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['AutoFilter']);
    expect(screen.getByText('BYPASS').tagName).toBe('SPAN');
  });

  it('links a shared pedal to the page of its plugin, without selecting it', () => {
    const { onSelect } = renderSlot({ isReadOnly: true, isLinked: true, wrapper: MemoryRouter });

    const link = screen.getByRole('link', { name: 'AutoFilter' });
    fireEvent.click(link);

    expect(link.getAttribute('href')).toBe('/plugin/c-autofilter');
    expect(screen.queryByRole('button')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('draws a pedal for a plugin without a picture', () => {
    renderSlot({ slot: { ...SLOT, plugin: { label: 'Wah', brand: 'Guitarix', controlPorts: [{}, {}] } } });

    expect(screen.getByRole('listitem').querySelector('img')).toBeNull();
    expect(screen.getByRole('listitem').querySelector('.chain-slot-drawn')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Wah' })).toBeDefined();
  });

  it.each([[undefined], [null]])('renders a nameless slot without crashing for the slot %j', (slot) => {
    render(<ul><ChainSlot slot={slot} /></ul>);

    expect(screen.getByRole('listitem').textContent).toContain('01');
  });

  it('ignores clicks without handlers', () => {
    render(<ul><ChainSlot slot={SLOT} index={1} count={3} /></ul>);

    screen.getAllByRole('button').forEach(button => fireEvent.click(button));

    expect(screen.getByRole('listitem')).toBeDefined();
  });
});
