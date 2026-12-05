// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import TablePagination from '.';

const readButton = name => screen.getByRole('button', { name });

describe('TablePagination', () => {
  it('tells the page and the number of pages', () => {
    render(<TablePagination page={2} pageCount={5} />);

    expect(screen.getByRole('navigation', { name: 'Pages of the list' }).textContent)
      .toContain('Page 2 of 5');
  });

  it('shows the page before and the page after', () => {
    const onPageChange = vi.fn();
    render(<TablePagination page={2} pageCount={5} onPageChange={onPageChange} />);

    fireEvent.click(readButton('Previous'));
    fireEvent.click(readButton('Next'));

    expect(onPageChange.mock.calls).toEqual([[1], [3]]);
  });

  it('disables Previous on the first page and Next on the last one', () => {
    const { rerender } = render(<TablePagination page={1} pageCount={3} />);

    expect([readButton('Previous').disabled, readButton('Next').disabled]).toEqual([true, false]);

    rerender(<TablePagination page={3} pageCount={3} />);

    expect([readButton('Previous').disabled, readButton('Next').disabled]).toEqual([false, true]);
  });

  it('shows a page past the last one as the last one', () => {
    render(<TablePagination page={9} pageCount={3} />);

    expect(screen.getByText('Page 3 of 3')).toBeTruthy();
    expect(readButton('Next').disabled).toBe(true);
  });

  it.each([undefined, 'next'])('ignores a click with the callback %p', onPageChange => {
    render(<TablePagination page={1} pageCount={3} onPageChange={onPageChange} />);

    expect(() => fireEvent.click(readButton('Next'))).not.toThrow();
  });

  it.each([0, 1, -2, '3', null])('renders nothing for %p pages', pageCount => {
    const { container } = render(<TablePagination page={1} pageCount={pageCount} />);

    expect(container.innerHTML).toBe('');
  });

  it('renders nothing without props', () => {
    const { container } = render(<TablePagination />);

    expect(container.innerHTML).toBe('');
  });
});
