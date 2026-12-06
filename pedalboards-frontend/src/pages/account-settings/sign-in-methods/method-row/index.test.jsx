// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import MethodRow from '.';

it('shows the name, the state and the action of a method', () => {
  render(
    <ul>
      <MethodRow icon={<svg />} label="GitHub" detail="Connected" action={<button type="button">Disconnect</button>} />
    </ul>
  );

  const row = screen.getByRole('listitem');

  expect(row.textContent).toBe('GitHubConnectedDisconnect');
  expect(row.querySelector('.method-row-icon').getAttribute('aria-hidden')).toBe('true');
});

it('leaves out the state and the action without them', () => {
  const { container } = render(<ul><MethodRow label="Email link" /></ul>);

  expect(container.querySelector('.method-row-detail')).toBeNull();
  expect(container.querySelector('.method-row-action')).toBeNull();
});
