// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import EmptyList from '.';

const renderEmptyList = props => render(
  <MemoryRouter>
    <EmptyList {...props} />
  </MemoryRouter>
);

const readTexts = container => Array.from(
  container.querySelectorAll('.empty-list > p, .empty-list > h2'),
  element => element.textContent
);

describe('EmptyList', () => {
  it('tells that the search finds no plugin, and offers to empty it or add one', () => {
    const { container } = renderEmptyList({ query: 'fuzz' });

    expect(readTexts(container)).toEqual([
      '0 results',
      'No plugin matches “fuzz”',
      'Check the spelling, or add it as a new plugin.'
    ]);
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add a plugin' }).getAttribute('href'))
      .toBe('/plugins/new');
  });

  it('empties the search with its button', () => {
    const onClearSearch = vi.fn();
    renderEmptyList({ query: 'fuzz', onClearSearch });

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(onClearSearch).toHaveBeenCalledOnce();
  });

  it.each([undefined, 'clear'])('ignores Clear search with the callback %p', onClearSearch => {
    renderEmptyList({ query: 'fuzz', onClearSearch });

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Clear search' })))
      .not.toThrow();
  });

  it.each(['', '   ', 42, null])('tells an empty catalogue for the search %p', query => {
    const { container } = renderEmptyList({ query });

    expect(readTexts(container)).toEqual([
      '0 plugins', 'No plugin yet', 'Add the first plugin of the catalogue.'
    ]);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tells an empty catalogue without props', () => {
    renderEmptyList({});

    expect(screen.getByRole('heading', { name: 'No plugin yet' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add a plugin' })).toBeTruthy();
  });
});
