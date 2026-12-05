// Constants
import { NEXT_TEXT, PAGINATION_LABEL, PREVIOUS_TEXT } from './constants';

// Utils
import { readPageSpan, toPageStatus } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} TablePaginationProps
 * @property {number} [page=1] - Page shown.
 * @property {number} [pageCount=0] - Number of pages of the list.
 * @property {(page: number) => void} [onPageChange] - Called with the page to show.
 */

/**
 * Pagination of the plugin table: "Page X of Y", with the buttons that show the page before and
 * the page after, each disabled at its end. Renders nothing for a list of one page or none.
 *
 * @param {TablePaginationProps} props - The page, the number of pages and the callback.
 * @returns {import('react').ReactElement|null} The pagination, or nothing.
 */
const TablePagination = ({ page = 1, pageCount = 0, onPageChange }) => {
  const pageSpan = readPageSpan({ page, pageCount });
  const hasSeveralPages = pageSpan.pageCount > 1;
  if (!hasSeveralPages) return null;

  const isFirstPage = pageSpan.page === 1;
  const isLastPage = pageSpan.page === pageSpan.pageCount;

  const showPage = nextPage => {
    if (typeof onPageChange === 'function') onPageChange(nextPage);
  };

  return (
    <nav className="table-pagination" aria-label={PAGINATION_LABEL}>
      <p className="table-pagination-status">{toPageStatus(pageSpan)}</p>
      <div className="table-pagination-buttons">
        <button
          type="button"
          className="btn"
          disabled={isFirstPage}
          onClick={() => showPage(pageSpan.page - 1)}
        >
          {PREVIOUS_TEXT}
        </button>
        <button
          type="button"
          className="btn"
          disabled={isLastPage}
          onClick={() => showPage(pageSpan.page + 1)}
        >
          {NEXT_TEXT}
        </button>
      </div>
    </nav>
  );
};

export default TablePagination;
