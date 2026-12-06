// Utils
import { render } from '../../../test-utils';

// Components
import DecisionSummary from '.';

describe('DecisionSummary', () => {
  it('shows the status, the day and the note of a rejection', () => {
    const { container } = render(
      <DecisionSummary submission={{ status: 'rejected', decidedAt: '2026-11-20T12:00:00.000Z', note: ' Same as RingMod. ' }} />
    );

    expect(container.querySelector('h2').textContent).toBe('Decision');
    expect(container.querySelector('.status-pill').textContent).toBe('Rejected');
    expect(container.querySelector('.status-pill').getAttribute('data-tone')).toBe('danger');
    expect(container.querySelector('.decision-summary-note').textContent).toBe('Your note: “Same as RingMod.”');
  });

  it('shows an approval without a note', () => {
    const { container } = render(<DecisionSummary submission={{ status: 'approved', decidedAt: null, note: null }} />);

    expect(container.querySelector('.status-pill').textContent).toBe('Approved');
    expect(container.querySelector('p').textContent).toBe('Approved.');
    expect(container.querySelector('.decision-summary-note')).toBeNull();
  });

  it('shows no pill for an unknown status', () => {
    const { container } = render(<DecisionSummary submission={{ status: 'toString' }} />);

    expect(container.querySelector('.status-pill')).toBeNull();
  });

  it('renders nothing without a proposal', () => {
    const { container } = render(<DecisionSummary />);

    expect(container.innerHTML).toBe('');
  });
});
