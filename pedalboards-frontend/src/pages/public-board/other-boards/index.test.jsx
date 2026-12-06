// Dependencies
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import OtherBoards from '.';

const BOARDS = [
  { slug: 'p3xq8m2ka7rt', name: 'Phase lead', pedalCount: 2 },
  { slug: 'm4ty7wq2zz8k', name: '  ', pedalCount: 1 }
];

/**
 * Renders the panel inside a router, which its links need.
 *
 * @param {Object} [props] - Props of the panel.
 */
const renderPanel = props => render(<OtherBoards {...props} />, { wrapper: MemoryRouter });

describe('OtherBoards', () => {
  it('links each other board of the author, with its count of pedals', () => {
    renderPanel({ authorName: 'Léa Martin', boards: BOARDS });

    const panel = screen.getByRole('complementary', { name: 'Other boards by Léa' });
    const links = within(panel).getAllByRole('link');
    expect(links.map(link => link.textContent)).toEqual(['Phase lead', 'My pedalboard']);
    expect(links.map(link => link.getAttribute('href'))).toEqual(['/b/p3xq8m2ka7rt', '/b/m4ty7wq2zz8k']);
    expect(within(panel).getAllByRole('listitem').map(item => item.lastChild.textContent)).toEqual(['2 pedals', '1 pedal']);
  });

  it('names an author without a display name as this member', () => {
    renderPanel({ authorName: '', boards: BOARDS });

    expect(screen.getByRole('heading', { name: 'Other boards by this member' })).toBeDefined();
  });

  it('skips the boards without a slug, and counts no pedal for a missing count', () => {
    renderPanel({ boards: [{ name: 'Lost' }, null, { slug: 'p3xq8m2ka7rt', name: 'Phase lead' }] });

    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual(['Phase lead']);
    expect(screen.getByText('0 pedals')).toBeDefined();
  });

  it.each([[[]], [undefined], [null], ['boards']])('renders nothing for the boards %j', (boards) => {
    const { container } = renderPanel({ boards });

    expect(container.innerHTML).toBe('');
  });
});
