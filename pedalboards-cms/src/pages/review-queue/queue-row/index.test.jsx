// Dependencies
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import QueueRow from '.';

const ROW = {
  id: 'proposal-1',
  title: 'Changes to LM Bitcrusher',
  kindLabel: 'Update',
  meta: 'By Léa Martin, today. Description and controls.',
  pictureUrl: 'https://cdn/bitcrusher.png',
  checks: { text: 'All checks pass', isFine: true },
  status: 'pending',
  statusLabel: 'Pending',
  statusTone: 'accent',
  link: { text: 'Review', to: '/review/proposal-1' }
};

const renderRow = (props) => {
  const router = createMemoryRouter([{ path: '*', element: <ul><QueueRow {...props} /></ul> }]);

  return render(<RouterProvider router={router} />);
};

describe('QueueRow', () => {
  it('shows the proposal, its checks, its status and a named link to its review', () => {
    const { container } = renderRow({ row: ROW });

    expect(container.querySelector('h2').textContent).toBe('Changes to LM Bitcrusher');
    expect(container.querySelector('.queue-row-kind').textContent).toBe('Update');
    expect(container.querySelector('.queue-row-meta').textContent).toBe('By Léa Martin, today. Description and controls.');
    expect(container.querySelector('img').getAttribute('src')).toBe('https://cdn/bitcrusher.png');
    expect(container.querySelector('img').getAttribute('alt')).toBe('');
    expect(container.querySelector('.queue-row-checks').textContent).toBe('All checks pass');
    expect(container.querySelector('.queue-row-checks').getAttribute('data-fine')).toBe('true');
    expect(container.querySelector('.status-pill').textContent).toBe('Pending');

    const link = container.querySelector('a');
    expect(link.getAttribute('href')).toBe('/review/proposal-1');
    expect(link.textContent).toBe('Review');
    expect(link.getAttribute('aria-label')).toBe('Review Changes to LM Bitcrusher');
  });

  it('marks checks to look at', () => {
    const { container } = renderRow({ row: { ...ROW, checks: { text: '1 check to look at', isFine: false } } });

    expect(container.querySelector('.queue-row-checks').getAttribute('data-fine')).toBe('false');
  });

  it('draws a pedal without a picture, and leaves out the checks of an answered proposal', () => {
    const { container } = renderRow({ row: { ...ROW, pictureUrl: '', checks: null } });

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.queue-row-pedal')).not.toBeNull();
    expect(container.querySelector('.queue-row-checks')).toBeNull();
  });

  it('renders nothing without a row', () => {
    const { container } = renderRow({});

    expect(container.querySelector('li')).toBeNull();
  });
});
