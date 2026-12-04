// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ControlTile from '.';

const CONTROL = {
  key: '0', name: 'Depth', min: 0, max: 1, defaultValue: 0.81, step: 0.01
};

const renderTile = props => render(<ul><ControlTile control={CONTROL} value={0.81} {...props} /></ul>);

it('names the slider by the control and shows its value and range', () => {
  renderTile();
  const slider = screen.getByRole('slider', { name: 'Depth' });

  expect(slider.value).toBe('0.81');
  expect(screen.getByText('0.81').getAttribute('aria-hidden')).toBe('true');
  expect(document.getElementById(slider.getAttribute('aria-describedby')).textContent).toBe('0 to 1, default 0.81');
});

it('gives the new value to its handler', () => {
  const onChange = vi.fn();
  renderTile({ onChange });

  fireEvent.change(screen.getByRole('slider', { name: 'Depth' }), { target: { value: '0.3' } });

  expect(onChange).toHaveBeenCalledWith(0.3);
});

it('moves without a handler', () => {
  renderTile();

  expect(() => fireEvent.change(screen.getByRole('slider', { name: 'Depth' }), { target: { value: '0.3' } })).not.toThrow();
});

it('gives each tile its own range description', () => {
  render(
    <ul>
      <ControlTile control={CONTROL} value={0.81} />
      <ControlTile control={{ ...CONTROL, key: '1', name: 'Rate' }} value={0.81} />
    </ul>
  );
  const [first, second] = screen.getAllByRole('slider');

  expect(first.getAttribute('aria-describedby')).not.toBe(second.getAttribute('aria-describedby'));
});
