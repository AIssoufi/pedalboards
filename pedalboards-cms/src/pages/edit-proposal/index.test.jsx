// Dependencies
import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { SubmissionService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import EditProposal from '.';

const TAPE_ECHO = { _id: 'lm-tape-echo', name: 'LM Tape Echo', brand: 'LM Audio' };
const UPDATE = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-tape-echo',
  fields: { brand: 'LM' },
  hasImage: false,
  status: 'changes_requested',
  note: 'Use the full name of the brand.',
  decidedAt: '2026-12-04T12:00:00.000Z'
};

// Renders the page of a proposal, once the API answered
const renderPage = async (id = 'proposal-1') => {
  const router = createMemoryRouter([
    { path: '/my-plugins/proposals/:submissionId', element: <EditProposal /> }
  ], { initialEntries: [`/my-plugins/proposals/${id}`] });
  render(<RouterProvider router={router} />);
  await flushPromises();
};

describe('EditProposal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the proposal with its changes and the note of the owner', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({ data: { plugins: [TAPE_ECHO], submissions: [UPDATE] } });
    await renderPage();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit LM Tape Echo');
    expect(screen.getByRole('textbox', { name: 'Brand' }).value).toBe('LM');
    expect(screen.getByRole('note').textContent).toContain('“Use the full name of the brand.”');
    expect(screen.getByRole('button', { name: 'Send changes for review' })).toBeTruthy();
  });

  it('tells that a proposal is no longer open', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({
      data: { plugins: [TAPE_ECHO], submissions: [{ ...UPDATE, status: 'rejected' }] }
    });
    await renderPage();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Your proposal');
    expect(screen.getByText(/This proposal is no longer open/)).toBeTruthy();
  });

  it('tells why the API refused the load', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockRejectedValue(Object.assign(new Error('the account is suspended'), { status: 403 }));
    await renderPage();

    expect(screen.getByText('the account is suspended')).toBeTruthy();
    expect(screen.queryByText(/no longer open/)).toBeNull();
  });
});
