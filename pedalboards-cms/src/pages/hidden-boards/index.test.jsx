// Dependencies
import { act } from 'react';
import { fireEvent } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { CommunityService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import HiddenBoards from '.';

// A day of the current year, at noon, which the page writes without its year
const DAY_OF_THIS_YEAR = new Date(new Date().getFullYear(), 0, 14, 12).toISOString();

const RIG = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  author: { name: 'Léa Martin', email: 'lea.martin@example.com' },
  reason: 'Its name insults another member.',
  hiddenAt: DAY_OF_THIS_YEAR
};
const CRUNCH = {
  ...RIG, slug: 'crunch234567', name: 'Crunch', author: { name: '', email: 'tom@example.com' }, reason: 'Spam.'
};

/**
 * Renders the page in a router.
 *
 * @returns {ReturnType<typeof render>} The rendered page.
 */
const renderHiddenBoards = () => {
  const router = createMemoryRouter([{ path: '/hidden-boards', element: <HiddenBoards /> }], { initialEntries: ['/hidden-boards'] });

  return render(<RouterProvider router={router} />);
};

// Renders the page, once the API answered
const renderPage = async () => {
  const view = renderHiddenBoards();
  await flushPromises();

  return view;
};

const readNames = container => Array.from(container.querySelectorAll('.hidden-board-row-name'), name => name.textContent);

describe('HiddenBoards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says that the hidden boards load, until the API answers', () => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockImplementation(() => new Promise(() => {}));
    const { container } = renderHiddenBoards();

    expect(container.querySelector('[role="status"]').textContent).toBe('Loading the hidden boards…');
    expect(container.querySelector('.hidden-boards-count')).toBeNull();
    expect(container.querySelector('.hidden-boards-empty')).toBeNull();
  });

  it('shows the title, the count and every hidden board, the last hidden first', async () => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 2 } });
    const { container } = await renderPage();

    expect(container.querySelector('.hidden-boards-eyebrow').textContent).toBe('Community');
    expect(container.querySelector('h1').textContent).toBe('Hidden boards');
    expect(container.querySelector('h1').getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('caption').textContent).toBe('Boards hidden from the public');
    expect(container.querySelector('.hidden-boards-count').textContent).toBe('2 hidden boards');
    expect(Array.from(container.querySelectorAll('thead th'), cell => cell.textContent))
      .toEqual(['Board', 'Author', 'Reason', 'Hidden', 'Actions']);
    expect(readNames(container)).toEqual(['Crunch', 'Funky wah rig']);
    expect(container.querySelector('.hidden-boards-empty')).toBeNull();
    expect(container.querySelector('.hidden-boards-footer').textContent).toBe(
      'Only you can open a hidden board. Open it on the site and choose "Show it again": its author gets an email.'
    );
  });

  it('gives each board its author, reason, day and a link to its page on the site', async () => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 2 } });
    const { container } = await renderPage();

    const [crunch, rig] = container.querySelectorAll('tbody tr');
    expect(rig.querySelector('.hidden-board-row-author').textContent).toBe('Léa Martin');
    expect(rig.querySelector('.hidden-board-row-detail').textContent).toBe('lea.martin@example.com');
    expect(rig.querySelector('.hidden-board-row-reason').textContent).toBe('Its name insults another member.');
    expect(rig.querySelector('time').textContent).toBe('14 January');
    expect(rig.querySelector('a').getAttribute('href')).toBe('http://localhost:3001/b/k7mq2x9pa4re');
    expect(rig.querySelector('a').getAttribute('aria-label')).toBe('Open Funky wah rig on the site (new tab)');
    expect(crunch.querySelector('.hidden-board-row-author').textContent).toBe('tom@example.com');
    expect(crunch.querySelector('.hidden-board-row-detail')).toBeNull();
  });

  it('says that no board is hidden', async () => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [], total: 0 } });
    const { container } = await renderPage();

    expect(container.querySelector('.hidden-boards-count').textContent).toBe('0 hidden boards');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(container.querySelector('.hidden-boards-empty').textContent).toBe('No board is hidden.');
  });

  it('tells when the API gave part of the boards', async () => {
    vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 240 } });
    const { container } = await renderPage();

    expect(container.querySelector('.hidden-boards-count').textContent).toBe('2 of 240 hidden boards');
  });

  it('takes out a board shown again on the site when the owner comes back to the page', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards').mockResolvedValue({ data: { boards: [CRUNCH, RIG], total: 2 } });
    const { container } = await renderPage();

    listHiddenBoards.mockResolvedValue({ data: { boards: [RIG], total: 1 } });
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(container.querySelector('.hidden-boards-card').getAttribute('aria-busy')).toBe('true');

    await flushPromises();

    expect(readNames(container)).toEqual(['Funky wah rig']);
    expect(container.querySelector('.hidden-boards-count').textContent).toBe('1 hidden board');
    expect(container.querySelector('.hidden-boards-card').getAttribute('aria-busy')).toBe('false');
  });

  it('tells why the boards could not load', async () => {
    vi.spyOn(CommunityService, 'listHiddenBoards')
      .mockRejectedValue(Object.assign(new Error('only the owner can do this'), { status: 403 }));
    const { container } = await renderPage();

    expect(container.querySelector('[role="alert"]').textContent).toBe('only the owner can do this');
    expect(container.querySelector('.api-unreachable')).toBeNull();
    expect(container.querySelector('.hidden-boards-empty')).toBeNull();
  });

  it('offers to try again when the API gives no answer', async () => {
    const listHiddenBoards = vi.spyOn(CommunityService, 'listHiddenBoards')
      .mockRejectedValueOnce(Object.assign(new Error('The plugin service is not responding'), { isNetworkError: true }))
      .mockResolvedValue({ data: { boards: [RIG], total: 1 } });
    const { container } = await renderPage();

    expect(container.textContent).toContain('The hidden boards could not load.');

    fireEvent.click(container.querySelector('.api-unreachable button'));
    await flushPromises();

    expect(listHiddenBoards).toHaveBeenCalledTimes(2);
    expect(readNames(container)).toEqual(['Funky wah rig']);
    expect(container.querySelector('.api-unreachable')).toBeNull();
  });
});
