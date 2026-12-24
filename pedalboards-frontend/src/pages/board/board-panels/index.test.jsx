// Dependencies
import { act, render } from '@testing-library/react';

// Components
import BoardPanels from '.';

// Constants
import { STACKED_PANELS_QUERY } from './constants';

// Utils
import { mockMatchMedia } from '../../../test-utils/media-query';

const PANELS = {
  rack: <section>Rack</section>,
  selectedPedal: <aside>Selected</aside>,
  installList: <section>Install</section>
};

const getPanels = container => [...container.querySelector('.board-panels').children];
const getTexts = container => getPanels(container).map(panel => panel.textContent);
const isSideBySide = container => container.querySelector('.board-panels').classList.contains('is-side-by-side');

afterEach(() => {
  delete window.matchMedia;
});

it('puts the selected pedal after the rack where the panels fit side by side', () => {
  mockMatchMedia(false);

  const { container } = render(<BoardPanels {...PANELS} />);

  expect(getTexts(container)).toEqual(['Rack', 'Selected', 'Install']);
  expect(isSideBySide(container)).toBe(true);
  expect(window.matchMedia).toHaveBeenCalledWith(STACKED_PANELS_QUERY);
});

it('puts the selected pedal before the rack where they are stacked', () => {
  mockMatchMedia(true);

  const { container } = render(<BoardPanels {...PANELS} />);

  expect(getTexts(container)).toEqual(['Selected', 'Rack', 'Install']);
  expect(isSideBySide(container)).toBe(false);
});

it('moves the panels when the layout changes, without making them again', () => {
  const { setMatches } = mockMatchMedia(false);
  const { container } = render(<BoardPanels {...PANELS} />);
  const [rack, selectedPedal, installList] = getPanels(container);

  act(() => setMatches(true));
  expect(getPanels(container)).toEqual([selectedPedal, rack, installList]);
  expect(getPanels(container)[1]).toBe(rack);
  expect(getPanels(container)[0]).toBe(selectedPedal);

  act(() => setMatches(false));
  expect(getPanels(container)[0]).toBe(rack);
  expect(getPanels(container)[1]).toBe(selectedPedal);
});

it('uses the layout side by side where the browser cannot answer media queries', () => {
  const { container } = render(<BoardPanels {...PANELS} />);

  expect(getTexts(container)).toEqual(['Rack', 'Selected', 'Install']);
});

it.each([
  ['no list to install', { ...PANELS, installList: null }, ['Selected', 'Rack']],
  ['no panel', {}, []]
])('renders with %s', (_case, panels, texts) => {
  mockMatchMedia(true);

  const { container } = render(<BoardPanels {...panels} />);

  expect(getTexts(container)).toEqual(texts);
});
