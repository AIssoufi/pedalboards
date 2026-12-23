// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import SystemList from '.';

it('shows each system with its formats, in the order given', () => {
  render(<SystemList rows={[{ name: 'Linux', formats: 'LV2' }, { name: 'macOS', formats: 'VST3, AU' }]} />);

  expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['Linux: LV2', 'macOS: VST3, AU']);
});

it('shows a system without a known format by its name alone', () => {
  render(<SystemList rows={[{ name: 'Windows', formats: '' }]} />);

  expect(screen.getByRole('listitem').textContent).toBe('Windows');
});

it.each([[{}], [{ rows: [] }]])('shows nothing without a system, for %j', (props) => {
  const { container } = render(<SystemList {...props} />);

  expect(container.childElementCount).toBe(0);
});
