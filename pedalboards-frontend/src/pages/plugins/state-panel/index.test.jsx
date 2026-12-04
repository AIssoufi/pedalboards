// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import StatePanel from '.';

it('shows the badge, the heading, the help and the actions', () => {
  render(
    <StatePanel art={<span>pedals</span>} badge="0 results" title="Nothing here" text="Try another filter.">
      <button type="button">Clear</button>
    </StatePanel>
  );

  expect(screen.getByText('0 results')).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Nothing here' })).toBeDefined();
  expect(screen.getByText('Try another filter.')).toBeDefined();
  expect(screen.getByRole('button', { name: 'Clear' })).toBeDefined();
});

it('hides the drawing from screen readers', () => {
  const { container } = render(<StatePanel art={<span>pedals</span>} title="Nothing here" />);

  expect(container.querySelector('.state-panel-art').getAttribute('aria-hidden')).toBe('true');
});

it('takes the role and the tone it is given', () => {
  render(<StatePanel tone="error" role="alert" title="Unplugged" />);

  expect(screen.getByRole('alert').className).toBe('state-panel state-panel-error');
});

it('shows a heading alone without the other props', () => {
  const { container } = render(<StatePanel />);

  expect(container.firstElementChild.className).toBe('state-panel state-panel-accent');
  expect(container.firstElementChild.getAttribute('role')).toBeNull();
  expect(container.querySelector('.state-panel-art')).toBeNull();
  expect(container.querySelector('.state-panel-badge')).toBeNull();
  expect(container.querySelector('.state-panel-text')).toBeNull();
  expect(screen.getByRole('heading', { level: 2 })).toBeDefined();
});
