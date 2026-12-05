// Utils
import { render } from '../../../../test-utils';

// Components
import SkeletonRow from '.';

// Renders the row in the body of a table, where it belongs
const renderRow = () => render(
  <table>
    <tbody>
      <SkeletonRow />
    </tbody>
  </table>
);

describe('SkeletonRow', () => {
  it('holds a cell for each column, in the shapes of a plugin row', () => {
    const { container } = renderRow();
    const cells = Array.from(container.querySelectorAll('td'));

    expect(cells).toHaveLength(5);
    expect(cells.map(cell => cell.querySelectorAll('.skeleton-row-shape').length))
      .toEqual([1, 2, 1, 2, 1]);
  });

  it('hides itself from screen readers, and holds no text', () => {
    const { container } = renderRow();
    const row = container.querySelector('tr');

    expect(row.getAttribute('aria-hidden')).toBe('true');
    expect(row.textContent).toBe('');
  });
});
