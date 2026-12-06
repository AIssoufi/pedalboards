// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import BoardCard from '.';

// Constants
import { PRIVATE_HINT, PUBLIC_HINT } from './constants';

const BOARD = {
  id: 'board-1',
  name: 'Funky wah rig',
  pedals: [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }],
  isPublic: true,
  slug: 'k7mq2x9pa4re',
  updatedAt: new Date(2026, 11, 3, 12).toISOString()
};
const NOW = new Date(2026, 11, 5, 15);

/**
 * Renders the card in a list, inside a router, with spies for its handlers.
 *
 * @param {Object} [props] - Props of the card.
 * @returns {Object} The spies, by handler.
 */
const renderCard = (props = {}) => {
  const handlers = { onOpen: vi.fn(), onToggleVisibility: vi.fn(), onDelete: vi.fn() };
  render(<ul><BoardCard board={BOARD} now={NOW} {...handlers} {...props} /></ul>, { wrapper: MemoryRouter });
  return handlers;
};

/**
 * Reads the description of an element, from the elements it names.
 *
 * @param {HTMLElement} element - The element.
 * @returns {string} The texts of its describers, joined by a space.
 */
const readDescription = element => element.getAttribute('aria-describedby').split(' ')
  .map(id => document.getElementById(id).textContent).join(' ');

describe('BoardCard', () => {
  it('shows the name, the count of the pedals and when the board changed', () => {
    renderCard();

    expect(screen.getByRole('heading', { level: 2, name: 'Funky wah rig' })).toBeDefined();
    expect(screen.getByText('2 pedals, updated 2 days ago')).toBeDefined();
    expect(document.querySelectorAll('.board-preview-pedal')).toHaveLength(2);
  });

  it('tells a public board, and what its pill does', () => {
    renderCard();

    const pill = screen.getByRole('button', { name: 'Public' });
    expect(pill.className).toContain('board-card-public');
    expect(pill.getAttribute('title')).toBe(PUBLIC_HINT);
    expect(readDescription(pill)).toBe(`Funky wah rig ${PUBLIC_HINT}`);
  });

  it('tells a private board', () => {
    renderCard({ board: { ...BOARD, isPublic: false } });

    const pill = screen.getByRole('button', { name: 'Private' });
    expect(pill.className).not.toContain('board-card-public');
    expect(readDescription(pill)).toBe(`Funky wah rig ${PRIVATE_HINT}`);
  });

  it('gives the board to each handler, its buttons naming it', () => {
    const { onOpen, onToggleVisibility, onDelete } = renderCard();

    const open = screen.getByRole('button', { name: 'Open' });
    expect(readDescription(open)).toBe('Funky wah rig');
    fireEvent.click(open);
    fireEvent.click(screen.getByRole('button', { name: 'Public' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Funky wah rig' }));

    expect(onOpen).toHaveBeenCalledWith(BOARD);
    expect(onToggleVisibility).toHaveBeenCalledWith(BOARD);
    expect(onDelete).toHaveBeenCalledWith(BOARD);
  });

  it('does nothing on the pill while its visibility changes', () => {
    const { onToggleVisibility } = renderCard({ isBusy: true });

    const pill = screen.getByRole('button', { name: 'Public' });
    fireEvent.click(pill);

    expect(pill.getAttribute('aria-disabled')).toBe('true');
    expect(onToggleVisibility).not.toHaveBeenCalled();
  });

  it('links a public board to its page, named by the board', () => {
    renderCard();

    const link = screen.getByRole('link', { name: 'Public page' });
    expect(link.getAttribute('href')).toBe('/b/k7mq2x9pa4re');
    expect(readDescription(link)).toBe('Funky wah rig');
  });

  it.each([
    ['a private board', { ...BOARD, isPublic: false }],
    ['a public board without a slug', { ...BOARD, slug: null }]
  ])('gives no public page to %s', (_, board) => {
    renderCard({ board });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('renders and clicks without props', () => {
    render(<ul><BoardCard /></ul>);

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(screen.getByRole('button', { name: 'Private' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete My pedalboard' }));

    expect(screen.getByRole('heading', { name: 'My pedalboard' })).toBeDefined();
    expect(screen.getByText('No pedal')).toBeDefined();
  });
});
