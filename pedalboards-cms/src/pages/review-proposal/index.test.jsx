// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { ReviewService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import ReviewProposal from '.';

const LEA = {
  id: 'member-lea', name: 'Léa Martin', role: 'author', status: 'active', pluginCount: 2
};

const PENDING = {
  submission: {
    id: 'proposal-1',
    kind: 'update',
    pluginId: 'lm-bitcrusher',
    fields: { description: 'Crushes bits.' },
    hasImage: false,
    status: 'pending',
    note: null,
    createdAt: '2026-12-06T08:00:00.000Z',
    updatedAt: '2026-12-06T08:00:00.000Z',
    decidedAt: null,
    author: LEA
  },
  plugin: {
    _id: 'lm-bitcrusher', name: 'LM Bitcrusher', description: 'Reduces the bit depth.', thumbnailUrl: 'https://cdn/bitcrusher.png'
  },
  checks: [{ id: 'controls', status: 'pass' }, { id: 'id', status: 'pass', pluginId: 'lm-bitcrusher' }],
  nextId: 'proposal-2'
};

const APPROVED = {
  ...PENDING,
  submission: {
    ...PENDING.submission, status: 'approved', decidedAt: '2026-12-06T09:00:00.000Z'
  },
  checks: null
};

// Renders the page of a proposal, once the API answered
const renderPage = async (path = '/review/proposal-1') => {
  const router = createMemoryRouter([
    { path: '/review', element: <h1>Queue</h1> },
    { path: '/review/:submissionId', element: <ReviewProposal /> }
  ], { initialEntries: [path] });
  const view = render(<RouterProvider router={router} />);
  await flushPromises();

  return { ...view, router };
};

describe('ReviewProposal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says that the proposal loads, under a title', () => {
    vi.spyOn(ReviewService, 'getProposal').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter([{ path: '/review/:submissionId', element: <ReviewProposal /> }], {
      initialEntries: ['/review/proposal-1']
    });
    const { container } = render(<RouterProvider router={router} />);

    expect(container.querySelector('h1').textContent).toBe('Proposal');
    expect(container.querySelector('[role="status"]').textContent).toBe('Loading the proposal…');
  });

  it('shows the proposal, its changes, its checks, its author and the decision', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({ data: PENDING });
    const { container } = await renderPage();

    expect(getProposal).toHaveBeenCalledWith('proposal-1');
    expect(container.querySelector('nav[aria-label="Breadcrumb"]').textContent).toBe('Review queue/Changes to LM Bitcrusher');
    expect(container.querySelector('nav a').getAttribute('href')).toBe('/review');
    expect(container.querySelector('h1').textContent).toBe('Changes to LM Bitcrusher');
    expect(container.querySelector('h1').getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('.review-proposal-eyebrow').textContent).toMatch(/^Update proposed by Léa Martin/);
    expect(container.querySelector('.review-proposal-lede').textContent).toBe('Nothing changes on the site until you approve.');
    expect(container.querySelector('.change-table tbody').textContent).toContain('Crushes bits.');
    expect(container.querySelectorAll('.check-list-line')).toHaveLength(2);
    expect(container.querySelector('.author-card img').getAttribute('src')).toBe('https://cdn/bitcrusher.png');
    expect(container.querySelector('.author-card-line').textContent).toBe('Plugin author, 2 live plugins');
    expect(container.querySelector('.decision-form legend').textContent).toBe('Your decision');
  });

  it('tells what the decision did, then leads to the next proposal', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({ data: PENDING });
    vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { submission: APPROVED.submission, nextId: 'proposal-2' } });
    const { container, router } = await renderPage();

    getProposal.mockResolvedValue({ data: APPROVED });
    fireEvent.click(container.querySelector('.decision-form-submit'));
    await flushPromises();
    await flushPromises();

    expect(getProposal).toHaveBeenCalledTimes(2);
    expect(container.querySelector('.decision-form')).toBeNull();
    expect(container.querySelector('.decision-done h2').textContent).toBe('Published');
    expect(container.querySelector('.review-proposal-lede').textContent).toBe('Approved: it is live on the site.');

    const next = { ...PENDING, submission: { ...PENDING.submission, id: 'proposal-2' } };
    getProposal.mockResolvedValue({ data: next });
    fireEvent.click(screen.getByRole('link', { name: 'Next in the queue' }));
    await flushPromises();

    expect(router.state.location.pathname).toBe('/review/proposal-2');
    expect(getProposal).toHaveBeenLastCalledWith('proposal-2');
    expect(container.querySelector('.decision-done')).toBeNull();
    expect(container.querySelector('.decision-form')).not.toBeNull();
  });

  it('shows the decision already taken on an answered proposal', async () => {
    vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({ data: APPROVED });
    const { container } = await renderPage();

    expect(container.querySelector('.decision-form')).toBeNull();
    expect(container.querySelector('.decision-summary .status-pill').textContent).toBe('Approved');
    expect(container.querySelector('.check-list-empty')).not.toBeNull();
  });

  it('shows the proposed picture of a proposal that holds one', async () => {
    vi.spyOn(ReviewService, 'getProposal').mockResolvedValue({
      data: { ...PENDING, submission: { ...PENDING.submission, hasImage: true } }
    });
    const { container } = await renderPage();

    expect(container.querySelector('.author-card img').getAttribute('src'))
      .toBe('http://localhost:8080/api/admin/submissions/proposal-1/image');
  });

  it('tells that a proposal is not found', async () => {
    vi.spyOn(ReviewService, 'getProposal').mockRejectedValue(Object.assign(new Error('proposal not found'), { status: 404 }));
    const { container } = await renderPage('/review/lost');

    expect(container.querySelector('h1').textContent).toBe('Proposal');
    expect(container.querySelector('[role="alert"]').textContent).toBe('proposal not found');
    expect(container.querySelector('.review-proposal-layout')).toBeNull();
  });

  it('offers to try again when the API gives no answer', async () => {
    const getProposal = vi.spyOn(ReviewService, 'getProposal')
      .mockRejectedValueOnce(Object.assign(new Error('The plugin service is not responding'), { isNetworkError: true }))
      .mockResolvedValue({ data: PENDING });
    const { container } = await renderPage();

    expect(container.textContent).toContain('The proposal could not load.');

    fireEvent.click(container.querySelector('.api-unreachable button'));
    await flushPromises();

    expect(getProposal).toHaveBeenCalledTimes(2);
    expect(container.querySelector('h1').textContent).toBe('Changes to LM Bitcrusher');
  });
});
