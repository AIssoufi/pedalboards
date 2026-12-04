// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ControlsPanel from '.';

const PORTS = [
  {
    name: 'Mode', min: 0, max: 1, default: 0
  },
  {
    name: 'Frequency', min: 20, max: 3400, default: 2500
  },
  {
    name: 'Q', min: 0, max: 1, default: 0.27000001072883606
  }
];

const getSlider = name => screen.getByRole('slider', { name });
const readTileTexts = () => [...document.querySelectorAll('.control-value')].map(value => value.textContent);

it('shows a tile with a slider for each control port', () => {
  render(<ControlsPanel controlPorts={PORTS} />);

  expect(screen.getByRole('region', { name: 'Controls' })).toBeDefined();
  expect(screen.getAllByRole('slider')).toHaveLength(3);
  expect(readTileTexts()).toEqual(['0', '2500', '0.27']);
});

it('gives each slider its bounds, its step and its default', () => {
  render(<ControlsPanel controlPorts={PORTS} />);
  const frequency = getSlider('Frequency');

  expect(frequency.getAttribute('min')).toBe('20');
  expect(frequency.getAttribute('max')).toBe('3400');
  expect(frequency.getAttribute('step')).toBe('10');
  expect(frequency.value).toBe('2500');
  expect(getSlider('Mode').getAttribute('step')).toBe('1');
  expect(getSlider('Q').getAttribute('step')).toBe('0.01');
});

it('describes each slider with its range', () => {
  render(<ControlsPanel controlPorts={PORTS} />);
  const q = getSlider('Q');

  expect(document.getElementById(q.getAttribute('aria-describedby')).textContent).toBe('0 to 1, default 0.27');
});

it('moves the value and the knob with the slider', () => {
  render(<ControlsPanel controlPorts={PORTS} />);

  fireEvent.change(getSlider('Q'), { target: { value: '0.5' } });

  expect(getSlider('Q').value).toBe('0.5');
  expect(readTileTexts()).toEqual(['0', '2500', '0.50']);
  expect(document.querySelectorAll('.control-knob')[2].style.getPropertyValue('--knob-turn')).toBe('0.5');
});

it('puts every control back to its default', () => {
  render(<ControlsPanel controlPorts={PORTS} />);
  fireEvent.change(getSlider('Mode'), { target: { value: '1' } });
  fireEvent.change(getSlider('Frequency'), { target: { value: '100' } });

  fireEvent.click(screen.getByRole('button', { name: 'Reset to defaults' }));

  expect(getSlider('Mode').value).toBe('0');
  expect(getSlider('Frequency').value).toBe('2500');
  expect(readTileTexts()).toEqual(['0', '2500', '0.27']);
});

it('builds the controls of ports with missing or reversed bounds', () => {
  render(<ControlsPanel controlPorts={[{ name: 'Gain', min: 10, max: -10, default: 2 }, { default: 0.5 }]} />);
  const gain = getSlider('Gain');

  expect([gain.getAttribute('min'), gain.getAttribute('max'), gain.value]).toEqual(['-10', '10', '2']);
  expect(getSlider('Control 2').value).toBe('0.5');
});

it('turns each knob from its default', () => {
  render(<ControlsPanel controlPorts={[{ name: 'Mix', min: 0, max: 4, default: 1 }]} />);
  const knob = document.querySelector('.control-knob');

  expect(knob.getAttribute('aria-hidden')).toBe('true');
  expect(knob.style.getPropertyValue('--knob-turn')).toBe('0.25');
});

it.each([
  ['no control port', []],
  ['no prop', undefined],
  ['entries that are not objects', [null, 'Gain', 3]],
  ['a value that is not a list', { name: 'Gain' }]
])('hides the panel for %s', (description, controlPorts) => {
  const { container } = render(<ControlsPanel controlPorts={controlPorts} />);

  expect(container.innerHTML).toBe('');
});
