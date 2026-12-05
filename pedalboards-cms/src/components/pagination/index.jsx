// Dependencies
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleLeft, faAngleRight } from '@fortawesome/free-solid-svg-icons';

// Constants
import {
  FIRST_PAGE, IGNORE_PAGE_CHANGE, NEXT_PAGE_TEXT, PREVIOUS_PAGE_TEXT
} from './constants';

// Utils
import { getLeftPageNumbers, getRightPageNumbers } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} PaginationProps
 * @property {number} [currentPage=1] - Page shown as current, from 1.
 * @property {number} [elementCount=0] - Number of pages of the list: the pagination renders
 * nothing without one.
 * @property {(page: number) => void} [onCurrentPageChange] - Called with the number of the page
 * that a click asks for; by default a handler that changes nothing.
 */

/**
 * Buttons to the previous page, the next page and the pages around the current one, which marks
 * the current page for screen readers. Renders nothing while the list has no page.
 *
 * @param {PaginationProps} props - The pages and the handler of a click.
 * @returns {import('react').ReactElement|null} The pagination, or nothing.
 */
const Pagination = ({
  elementCount = 0, currentPage = FIRST_PAGE, onCurrentPageChange = IGNORE_PAGE_CHANGE
}) => {
  if (!elementCount || elementCount <= 0) return null;

  const goToPreviousPage = () => onCurrentPageChange(currentPage - 1);
  const goToNextPage = () => onCurrentPageChange(currentPage + 1);

  const leftPageNumbers = getLeftPageNumbers({ currentPage });
  const rightPageNumbers = getRightPageNumbers({ currentPage, pageCount: elementCount });

  return (
    <div className="navigation">
      <button type="button" className="previous-page" onClick={goToPreviousPage}>
        <FontAwesomeIcon icon={faAngleLeft} />
        <span>{PREVIOUS_PAGE_TEXT}</span>
      </button>
      <div className="page-numbers">
        {leftPageNumbers.map(pageNumber => (
          <button
            type="button"
            key={pageNumber}
            onClick={() => onCurrentPageChange(pageNumber)}
          >
            {pageNumber}
          </button>
        ))}
        <button type="button" className="current-page" aria-current="page">{currentPage}</button>
        {rightPageNumbers.map(pageNumber => (
          <button
            type="button"
            key={pageNumber}
            onClick={() => onCurrentPageChange(pageNumber)}
          >
            {pageNumber}
          </button>
        ))}
      </div>
      <button type="button" className="next-page" onClick={goToNextPage}>
        <span>{NEXT_PAGE_TEXT}</span>
        <FontAwesomeIcon icon={faAngleRight} />
      </button>
    </div>
  );
};

export default Pagination;
