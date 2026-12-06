// Dependencies
import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';

// Services
import { SubmissionService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import ProposeChanges from '.';

const TAPE_ECHO = {
  _id: 'lm-tape-echo', name: 'LM Tape Echo', brand: 'LM Audio', screenshotUrl: 'https://cdn/tape-echo.png'
};

// Shows the id of the proposal that the page leads to
const ProposalPage = () => <p data-testid="proposal">{useParams().submissionId}</p>;

// Renders the page for a plugin, once the API answered
const renderPage = async (id = 'lm-tape-echo') => {
  const router = createMemoryRouter([
    { path: '/my-plugins/:id/changes', element: <ProposeChanges /> },
    { path: '/my-plugins/proposals/:submissionId', element: <ProposalPage /> }
  ], { initialEntries: [`/my-plugins/${id}/changes`] });
  render(<RouterProvider router={router} />);
  await flushPromises();

  return router;
};

describe('ProposeChanges', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the form of the changes to a plugin of the member', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({ data: { plugins: [TAPE_ECHO], submissions: [] } });
    await renderPage();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit LM Tape Echo');
    expect(screen.getByRole('textbox', { name: 'Brand' }).value).toBe('LM Audio');
    expect(document.querySelector('.preview-card-picture').getAttribute('src')).toBe('https://cdn/tape-echo.png');
  });

  it('opens the proposal of a plugin whose changes are already in review', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({
      data: {
        plugins: [TAPE_ECHO],
        submissions: [{
          id: 'proposal-1', kind: 'update', pluginId: 'lm-tape-echo', status: 'pending'
        }]
      }
    });
    const router = await renderPage();

    expect(router.state.location.pathname).toBe('/my-plugins/proposals/proposal-1');
    expect(screen.getByTestId('proposal').textContent).toBe('proposal-1');
  });

  it('tells a member that the plugin is not theirs', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue({ data: { plugins: [TAPE_ECHO], submissions: [] } });
    await renderPage('abgate');

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Propose changes');
    expect(screen.getByText(/This plugin is not one of yours/)).toBeTruthy();
  });

  it('says that the plugins load, until the API answers', () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter([{ path: '/my-plugins/:id/changes', element: <ProposeChanges /> }], {
      initialEntries: ['/my-plugins/lm-tape-echo/changes']
    });
    render(<RouterProvider router={router} />);

    expect(document.querySelector('.author-page-status-loading').textContent).toBe('Loading your plugins…');
    expect(screen.queryByText(/not one of yours/)).toBeNull();
  });
});
