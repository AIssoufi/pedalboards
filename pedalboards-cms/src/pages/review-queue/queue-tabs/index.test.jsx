// Dependencies
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import QueueTabs from '.';

const TABS = [
  { status: 'pending', label: 'Pending', count: 3 },
  { status: 'changes_requested', label: 'Changes requested', count: 1 },
  { status: 'approved', label: 'Approved', count: 0 },
  { status: 'rejected', label: 'Rejected', count: 2 }
];

const renderTabs = (props) => {
  const router = createMemoryRouter([{ path: '*', element: <QueueTabs {...props} /> }], { initialEntries: ['/review'] });

  return render(<RouterProvider router={router} />);
};

const readTabs = container => Array.from(container.querySelectorAll('a'), link => ({
  text: link.textContent,
  href: link.getAttribute('href'),
  current: link.getAttribute('aria-current')
}));

describe('QueueTabs', () => {
  it('links to each tab with its count, in a named navigation', () => {
    const { container } = renderTabs({ tabs: TABS, currentStatus: 'approved' });

    expect(container.querySelector('nav').getAttribute('aria-label')).toBe('Statuses');
    expect(readTabs(container)).toEqual([
      { text: 'Pending3', href: '/review', current: null },
      { text: 'Changes requested1', href: '/review?status=changes_requested', current: null },
      { text: 'Approved0', href: '/review?status=approved', current: 'page' },
      { text: 'Rejected2', href: '/review?status=rejected', current: null }
    ]);
  });

  it('marks no tab without a current status', () => {
    const { container } = renderTabs({ tabs: TABS });

    expect(container.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('renders an empty navigation without tabs', () => {
    const { container } = renderTabs({});

    expect(container.querySelector('nav').children).toHaveLength(0);
  });
});
