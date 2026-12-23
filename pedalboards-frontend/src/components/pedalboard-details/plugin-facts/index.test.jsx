// Dependencies
import { render, screen, within } from '@testing-library/react';

// Components
import PluginFacts from '.';

// Pairs each term of the list with its description
const readFacts = () => [...document.querySelectorAll('dt')]
  .map(term => [term.textContent, term.nextElementSibling.textContent]);

const UNKNOWN_FACTS = [['Runs on', 'Unknown'], ['Price', 'Unknown'], ['Licence', 'Unknown']];

it('shows the systems with their formats, the price and the licence', () => {
  render(<PluginFacts systems={{ macos: ['au', 'vst3'], linux: ['lv2'] }} price="free" licence="GPL-3.0-or-later" />);
  const systems = within(screen.getByRole('list')).getAllByRole('listitem');

  expect(systems.map(system => system.textContent)).toEqual(['Linux: LV2', 'macOS: VST3, AU']);
  expect(readFacts().slice(1)).toEqual([['Price', 'Free'], ['Licence', 'GPL-3.0-or-later']]);
  expect(screen.queryByText('Unknown')).toBeNull();
});

it('shows a system without a known format by its name alone', () => {
  render(<PluginFacts systems={{ windows: [] }} />);

  expect(screen.getByRole('listitem').textContent).toBe('Windows');
});

it('says that a plugin is paid', () => {
  render(<PluginFacts price="paid" />);

  expect(readFacts()).toEqual([['Runs on', 'Unknown'], ['Price', 'Paid'], ['Licence', 'Unknown']]);
});

it.each([
  [{}],
  [{ systems: null, price: null, licence: null }],
  [{ systems: {}, price: '', licence: '  ' }],
  [{ systems: 'linux', price: 'constructor', licence: 3 }],
  [{ systems: { beos: ['lv2'] }, price: ['free'], licence: {} }]
])('says each fact that is missing or not readable, for %j', (props) => {
  render(<PluginFacts {...props} />);

  expect(readFacts()).toEqual(UNKNOWN_FACTS);
  expect(screen.queryByRole('list')).toBeNull();
});

it('shows markup in a licence as text', () => {
  render(<PluginFacts licence="<b>MIT</b>" />);

  expect(readFacts()[2]).toEqual(['Licence', '<b>MIT</b>']);
});
