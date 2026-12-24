// Dependencies
import { createRef } from 'react';
import {
  fireEvent, render, screen, within
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SignalChain from '.';

// Constants
import { RETRY_TEXT } from '../load-error/constants';
import { CHAIN_LABEL, LOAD_ERROR_TEXT, PEDALS_LABEL } from './constants';

const SLOTS = [
  { id: 'abgate', isOn: true, plugin: { label: 'abGate' } },
  { id: 'rkr-distortion', isOn: false, plugin: { label: 'Distortion' } },
  { id: 'cs-chorus-1', isOn: true, plugin: { label: 'CS Chorus 1' } }
];

const LOADING_SLOT = {
  id: 'c-autofilter', isOn: true, plugin: null, isLoading: true
};

const queryPlaces = () => document.querySelectorAll('.chain-slot-placeholder');
const getSlotTexts = () => within(screen.getByRole('list', { name: PEDALS_LABEL }))
  .getAllByRole('listitem')
  .map(slot => slot.querySelector('.chain-slot-title').textContent);

describe('SignalChain', () => {
  it('is a region that lists the pedals in their order, between the input and the output', () => {
    render(<SignalChain slots={SLOTS} />);

    const chain = screen.getByRole('region', { name: CHAIN_LABEL });
    expect(getSlotTexts()).toEqual(['abGate', 'Distortion', 'CS Chorus 1']);
    expect(chain.textContent.startsWith('INGuitar')).toBe(true);
    expect(chain.textContent).toContain('OUTAmp');
  });

  it('dims the cable after a bypassed pedal', () => {
    render(<SignalChain slots={SLOTS} />);

    const slots = screen.getAllByRole('listitem');
    expect(slots.map(slot => slot.classList.contains('chain-slot-after-bypass'))).toEqual([false, false, true]);
    expect(document.querySelector('.signal-chain-cable-off')).toBeNull();
  });

  it('dims the cable to the amp after a bypassed last pedal', () => {
    render(<SignalChain slots={SLOTS.slice(0, 2)} />);

    expect(document.querySelector('.signal-chain-cable-off')).not.toBeNull();
  });

  it('marks the selected pedal', () => {
    render(<SignalChain slots={SLOTS} selectedId="rkr-distortion" />);

    expect(screen.getByRole('button', { name: 'Distortion', pressed: true })).toBeDefined();
    expect(screen.getByRole('button', { name: 'abGate', pressed: false })).toBeDefined();
  });

  it('offers no change on a shared chain', () => {
    render(<SignalChain slots={SLOTS} isReadOnly />);

    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /click to bypass/ })).toBeNull();
  });

  it('links each pedal to the page of its plugin on demand', () => {
    render(<SignalChain slots={SLOTS} isReadOnly hasPedalLinks />, { wrapper: MemoryRouter });

    const links = within(screen.getByRole('list', { name: PEDALS_LABEL })).getAllByRole('link');
    expect(links.map(link => link.getAttribute('href'))).toEqual(SLOTS.map(({ id }) => `/plugin/${id}`));
  });

  it('shows its message under the pedals, and gives its region to the ref', () => {
    const ref = createRef();
    render(<SignalChain slots={[]} ref={ref}><p>Your chain is empty.</p></SignalChain>);

    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('Your chain is empty.')).toBeDefined();
    expect(ref.current).toBe(screen.getByRole('region', { name: CHAIN_LABEL }));
    expect(ref.current.getAttribute('tabindex')).toBe('-1');
  });

  it('holds the place of a pedal that loads, among the others', () => {
    render(<SignalChain slots={[SLOTS[0], LOADING_SLOT, SLOTS[2]]} />);

    const items = [...document.querySelectorAll('.signal-chain-slots > li')];
    expect(items.map(item => item.classList.contains('chain-slot-placeholder'))).toEqual([false, true, false]);
    expect(getSlotTexts()).toEqual(['abGate', 'CS Chorus 1']);
    // Numbered by its place, so that the number does not change once the pedal is there
    expect(items[2].textContent).toContain('03');
  });

  it('draws a chain that loads with its places alone, and no list for a screen reader', () => {
    render(<SignalChain slots={[LOADING_SLOT, { ...LOADING_SLOT, id: 'abgate', isOn: false }]} />);

    expect(queryPlaces()).toHaveLength(2);
    expect(screen.queryByRole('list')).toBeNull();
    expect(document.querySelector('.signal-chain-cable-loading')).not.toBeNull();
    expect(document.querySelector('.signal-chain-cable-off')).toBeNull();
  });

  it('draws the cable to the amp as usual once nothing loads', () => {
    render(<SignalChain slots={SLOTS} />);

    expect(document.querySelector('.signal-chain-cable-loading')).toBeNull();
  });

  it('says that the pedals failed to load, beside those it has, and asks again', () => {
    const onRetry = vi.fn();
    render(<SignalChain slots={SLOTS.slice(0, 1)} hasFailed onRetry={onRetry} />);

    expect(getSlotTexts()).toEqual(['abGate']);
    expect(screen.getByRole('alert').textContent).toBe(LOAD_ERROR_TEXT);

    fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('says nothing of a failure without one', () => {
    render(<SignalChain slots={SLOTS} />);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: RETRY_TEXT })).toBeNull();
  });

  it.each([
    ['no slots', undefined],
    ['slots that are not a list', 'abgate'],
    ['slots without an id', [null, {}, { id: '' }, { id: 4 }]]
  ])('draws an empty chain for %s', (description, slots) => {
    render(<SignalChain slots={slots} />);

    expect(screen.getByRole('region', { name: CHAIN_LABEL })).toBeDefined();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('skips the slots without an id among valid ones', () => {
    render(<SignalChain slots={[null, SLOTS[0], { isOn: true }]} />);

    expect(getSlotTexts()).toEqual(['abGate']);
  });
});
