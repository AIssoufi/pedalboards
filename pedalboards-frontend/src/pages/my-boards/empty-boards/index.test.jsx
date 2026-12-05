// Dependencies
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import EmptyBoards from '.';

// Constants
import { BUILD_TEXT, EMPTY_TEXT, EMPTY_TITLE } from './constants';

describe('EmptyBoards', () => {
  it('tells that the account holds no board, and links to the builder', () => {
    render(<EmptyBoards />, { wrapper: MemoryRouter });

    expect(screen.getByRole('heading', { level: 2, name: EMPTY_TITLE })).toBeDefined();
    expect(screen.getByText(EMPTY_TEXT)).toBeDefined();
    expect(screen.getByRole('link', { name: BUILD_TEXT }).getAttribute('href')).toBe('/board');
    expect(document.querySelector('.empty-boards-slot').getAttribute('aria-hidden')).toBe('true');
  });
});
