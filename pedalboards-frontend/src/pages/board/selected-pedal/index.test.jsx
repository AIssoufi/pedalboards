// Dependencies
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SelectedPedal from '.';

// Constants
import { NO_SELECTION_TEXT, PANEL_HEADING } from './constants';

const SLOT = {
  id: 'c-autofilter',
  isOn: true,
  plugin: { label: 'AutoFilter', brand: ' CAPS ', categories: ['Filter', 'Modulator'] }
};

const renderPanel = props => render(<MemoryRouter><SelectedPedal {...props} /></MemoryRouter>);

/**
 * Reads the terms of the panel and their values.
 *
 * @returns {Object<string, string>} Values by term.
 */
const getFacts = () => Object.fromEntries([...document.querySelectorAll('.selected-pedal-fact')]
  .map(fact => [fact.querySelector('dt').textContent, fact.querySelector('dd').textContent]));

describe('SelectedPedal', () => {
  it('is a landmark named by its heading, which asks to pick a pedal when none is', () => {
    renderPanel();

    expect(screen.getByRole('complementary', { name: PANEL_HEADING })).toBeDefined();
    expect(screen.getByText(NO_SELECTION_TEXT)).toBeDefined();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows the pedal: its name, brand and category, place and state', () => {
    renderPanel({ slot: SLOT, index: 1 });

    expect(screen.getByText('AutoFilter')).toBeDefined();
    expect(screen.getByText('CAPS, Filter')).toBeDefined();
    expect(getFacts()).toEqual({ Position: '02', State: 'ON' });
  });

  it('shows a bypassed pedal', () => {
    renderPanel({ slot: { ...SLOT, isOn: false }, index: 0 });

    expect(getFacts()).toEqual({ Position: '01', State: 'BYPASS' });
    expect(document.querySelector('.selected-pedal-off')).not.toBeNull();
  });

  it('links to the controls of the pedal, named after it', () => {
    renderPanel({ slot: SLOT, index: 1 });

    const link = screen.getByRole('link', { name: 'Open controls of AutoFilter' });
    expect(link.getAttribute('href')).toBe('/plugin/c-autofilter');
  });

  it('leaves out what the plugin does not give', () => {
    renderPanel({ slot: { id: '', isOn: true, plugin: null } });

    expect(document.querySelector('.selected-pedal-meta')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(getFacts()).toEqual({ Position: '01', State: 'ON' });
  });
});
