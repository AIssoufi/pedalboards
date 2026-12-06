// Utils
import { render } from '../../test-utils';

// Components
import StatusPill from '.';

describe('StatusPill', () => {
  it('shows the status in the color of its tone, with a dot hidden from screen readers', () => {
    const { container } = render(<StatusPill label="Pending" tone="accent" />);
    const pill = container.querySelector('.status-pill');

    expect(pill.textContent).toBe('Pending');
    expect(pill.getAttribute('data-tone')).toBe('accent');
    expect(pill.querySelector('.status-pill-dot').getAttribute('aria-hidden')).toBe('true');
  });

  it.each([undefined, 'loud', 3])('shows the tone %j as neutral', (tone) => {
    const { container } = render(<StatusPill label="Active" tone={tone} />);

    expect(container.querySelector('.status-pill').getAttribute('data-tone')).toBe('neutral');
  });

  it.each([undefined, '', '  ', 7])('renders nothing for the label %j', (label) => {
    const { container } = render(<StatusPill label={label} tone="ok" />);

    expect(container.innerHTML).toBe('');
  });
});
