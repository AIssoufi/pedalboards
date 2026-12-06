// Dependencies
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { SubmissionService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import MyPlugins from '.';

const BITCRUSHER = { _id: 'lm-bitcrusher', name: 'LM Bitcrusher', liveSince: '2026-11-14T12:00:00.000Z' };
const OCTAVER = {
  id: 'proposal-2',
  kind: 'new',
  pluginId: 'lm-octaver',
  fields: { name: 'LM Octaver' },
  hasImage: false,
  status: 'pending',
  note: null,
  updatedAt: '2026-12-05T12:00:00.000Z',
  decidedAt: null
};

// Renders the page at its address, once the API answered
const renderPage = async () => {
  const router = createMemoryRouter([
    { path: '/my-plugins', element: <MyPlugins /> },
    { path: '/my-plugins/new', element: <h1>Propose form</h1> }
  ], { initialEntries: ['/my-plugins'] });
  const view = render(<RouterProvider router={router} />);
  await flushPromises();

  return { ...view, router };
};

const answerWith = ({ plugins = [], submissions = [] }) => ({ data: { plugins, submissions } });

describe('MyPlugins', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says that the plugins load, until the API answers', () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockImplementation(() => new Promise(() => {}));
    const router = createMemoryRouter([{ path: '/', element: <MyPlugins /> }]);
    render(<RouterProvider router={router} />);

    expect(document.querySelector('.my-plugins-loading').getAttribute('role')).toBe('status');
    expect(document.querySelector('.my-plugins-loading').textContent).toBe('Loading your plugins…');
  });

  it('shows the head of the author space, with the way to propose a plugin', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue(answerWith({ plugins: [BITCRUSHER] }));
    const { container } = await renderPage();

    expect(container.querySelector('.my-plugins-eyebrow').textContent).toBe('Author space');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('My plugins');
    expect(screen.getByText('The plugins you proposed, and where each one stands.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Propose a plugin' }).getAttribute('href')).toBe('/my-plugins/new');
    expect(container.querySelector('.my-plugins-footer').textContent)
      .toBe('A proposal in review can be withdrawn; a live plugin changes only once its update is approved.');
  });

  it('lists a card for each plugin and proposal, the one in review first', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue(answerWith({ plugins: [BITCRUSHER], submissions: [OCTAVER] }));
    await renderPage();

    const list = screen.getByRole('list', { name: 'Your plugins and proposals' });
    const titles = Array.from(list.querySelectorAll('h2')).map(title => title.textContent);

    expect(titles).toEqual(['LM Octaver', 'LM Bitcrusher']);
    expect(screen.queryByText('No plugin yet')).toBeNull();
  });

  it('invites a member without a plugin to propose one', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue(answerWith({}));
    await renderPage();

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('No plugin yet');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('withdraws a proposal, then tells it, loads the list again and focuses the heading', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins')
      .mockResolvedValueOnce(answerWith({ plugins: [BITCRUSHER], submissions: [OCTAVER] }))
      .mockResolvedValueOnce(answerWith({ plugins: [BITCRUSHER] }));
    vi.spyOn(SubmissionService, 'withdraw').mockResolvedValue({ msg: 'proposal deleted' });
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Withdraw, LM Octaver' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    });
    await flushPromises();

    expect(SubmissionService.withdraw).toHaveBeenCalledWith('proposal-2');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('Proposal of LM Octaver withdrawn')).toBeTruthy();
    expect(screen.queryByText('LM Octaver')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('keeps a proposal that the member chose to keep', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockResolvedValue(answerWith({ submissions: [OCTAVER] }));
    vi.spyOn(SubmissionService, 'withdraw');
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Withdraw, LM Octaver' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    });

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(SubmissionService.withdraw).not.toHaveBeenCalled();
  });

  it('tells that the API cannot be reached, and tries again', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins')
      .mockRejectedValueOnce(Object.assign(new Error('The request failed (503)'), {
        status: 503, requestLine: { method: 'GET', path: '/api/me/submissions' }
      }))
      .mockResolvedValueOnce(answerWith({ plugins: [BITCRUSHER] }));
    const { container } = await renderPage();

    expect(container.textContent).toContain('Your plugins could not load.');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    });
    await flushPromises();

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('LM Bitcrusher');
  });

  it('tells why the API refused the list', async () => {
    vi.spyOn(SubmissionService, 'getMyPlugins').mockRejectedValue(Object.assign(new Error('the account is suspended'), { status: 403 }));
    await renderPage();

    expect(screen.getByText('the account is suspended')).toBeTruthy();
    expect(screen.queryByText('No plugin yet')).toBeNull();
  });
});
