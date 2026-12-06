// Dependencies
import { act } from 'react';
import { fireEvent } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { ReviewService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import ReviewQueue from '.';

const COUNTS = {
  pending: 1, changes_requested: 0, approved: 2, rejected: 0
};

const ITEM = {
  submission: {
    id: 'proposal-1',
    kind: 'new',
    pluginId: 'tb-fuzz',
    fields: { name: 'TB Fuzz', controlPorts: [] },
    hasImage: false,
    status: 'pending',
    note: null,
    updatedAt: '2026-12-05T12:00:00.000Z',
    decidedAt: null,
    author: { id: 'member-tom', name: 'Tom Becker' }
  },
  plugin: null,
  checks: [{ id: 'controls', status: 'pass' }]
};

// Renders the page at an address, once the API answered
const renderPage = async (path = '/review') => {
  const router = createMemoryRouter([
    { path: '/review', element: <ReviewQueue /> },
    { path: '/review/:submissionId', element: <h1>Review page</h1> }
  ], { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  await flushPromises();

  return { ...view, router };
};

const answerWith = ({ counts = COUNTS, submissions = [] } = {}) => ({ data: { counts, submissions } });

describe('ReviewQueue', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says that the proposals load, until the API answers', () => {
    vi.spyOn(ReviewService, 'getQueue').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter([{ path: '/review', element: <ReviewQueue /> }], { initialEntries: ['/review'] });
    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelector('[role="status"]').textContent).toBe('Loading the proposals…');
  });

  it('shows the title, the tabs with their counts and the pending proposals', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue').mockResolvedValue(answerWith({ submissions: [ITEM] }));
    const { container } = await renderPage();

    expect(getQueue).toHaveBeenCalledWith('pending');
    expect(container.querySelector('.review-queue-eyebrow').textContent).toBe('Moderation');
    expect(container.querySelector('h1').textContent).toBe('Review queue');
    expect(container.querySelector('h1').getAttribute('tabindex')).toBe('-1');
    expect(Array.from(container.querySelectorAll('.queue-tab'), tab => tab.textContent))
      .toEqual(['Pending1', 'Changes requested0', 'Approved2', 'Rejected0']);
    expect(container.querySelector('[aria-current="page"]').textContent).toBe('Pending1');
    expect(container.querySelector('ul').getAttribute('aria-label')).toBe('Proposals');
    expect(container.querySelector('.queue-row h2').textContent).toBe('TB Fuzz');
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('opens the tab of the address, and another one from its link', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue').mockResolvedValue(answerWith());
    const { container, router } = await renderPage('/review?status=approved');

    expect(getQueue).toHaveBeenCalledWith('approved');
    expect(container.querySelector('[aria-current="page"]').textContent).toBe('Approved2');
    expect(container.querySelector('.review-queue-empty').textContent).toBe('Nothing here yet.');

    fireEvent.click(container.querySelector('a[href="/review?status=rejected"]'));
    await flushPromises();

    expect(router.state.location.search).toBe('?status=rejected');
    expect(getQueue).toHaveBeenLastCalledWith('rejected');
    expect(container.querySelector('.review-queue-empty').textContent).toBe('Nothing here.');
  });

  it('opens the pending tab for an unknown status', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue').mockResolvedValue(answerWith());
    const { container } = await renderPage('/review?status=lost');

    expect(getQueue).toHaveBeenCalledWith('pending');
    expect(container.querySelector('.review-queue-empty').textContent).toBe('Nothing here. The queue is clear.');
  });

  it('opens the review of a proposal from its row', async () => {
    vi.spyOn(ReviewService, 'getQueue').mockResolvedValue(answerWith({ submissions: [ITEM] }));
    const { container, router } = await renderPage();

    await act(() => fireEvent.click(container.querySelector('.queue-row-link')));

    expect(router.state.location.pathname).toBe('/review/proposal-1');
  });

  it('tells why the queue could not load', async () => {
    vi.spyOn(ReviewService, 'getQueue').mockRejectedValue(Object.assign(new Error('only the owner can do this'), { status: 403 }));
    const { container } = await renderPage();

    expect(container.textContent).toContain('only the owner can do this');
    expect(container.querySelector('.review-queue-empty')).toBeNull();
  });

  it('offers to try again when the API gives no answer', async () => {
    const getQueue = vi.spyOn(ReviewService, 'getQueue')
      .mockRejectedValueOnce(Object.assign(new Error('The plugin service is not responding'), { isNetworkError: true }))
      .mockResolvedValue(answerWith({ submissions: [ITEM] }));
    const { container } = await renderPage();

    expect(container.textContent).toContain('The review queue could not load.');

    fireEvent.click(container.querySelector('.api-unreachable button'));
    await flushPromises();

    expect(getQueue).toHaveBeenCalledTimes(2);
    expect(container.querySelector('.queue-row h2').textContent).toBe('TB Fuzz');
  });
});
