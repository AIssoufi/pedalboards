// Components
import Arrow from './arrow';

// Constants
import { FIRST_PAGE } from '../../utils/page/constants';
import {
  NEXT_ARROW_PATH,
  NEXT_PAGE_LABEL,
  PAGE_GAP,
  PAGINATION_LABEL,
  PREVIOUS_ARROW_PATH,
  PREVIOUS_PAGE_LABEL
} from './constants';

// Utils
import { isPageNumber } from '../../utils/page';
import { getPageItems } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link Pagination}.
 *
 * @typedef {Object} PaginationProps
 * @property {number} [currentPage=1] - Page shown, in amber among the page numbers.
 * @property {number} [elementCount=0] - Number of pages. Nothing renders when it is not a positive
 *   integer.
 * @property {(page: number) => void} [onCurrentPageChange] - Called with the page number that the
 *   visitor picks.
 */

/**
 * Navigation between the pages of a list: the buttons of the page before and after around the
 * page numbers, which hold the first and last pages, the pages next to the current one, in amber,
 * and a gap in place of the others. Renders nothing without pages. The button of the page before
 * on the first page, and of the page after on the last one, are marked with `aria-disabled` and do
 * nothing: the `disabled` attribute would drop the focus of the visitor who reaches the end from
 * the keyboard.
 *
 * @param {PaginationProps} props - Props of the component.
 */
const Pagination = ({
  elementCount = 0, currentPage = FIRST_PAGE, onCurrentPageChange
}) => {
  const shownPage = isPageNumber(currentPage) ? currentPage : FIRST_PAGE;
  const pageItems = getPageItems({ currentPage: shownPage, pageCount: elementCount });
  if (pageItems.length === 0) return null;

  const showPage = (page) => {
    if (typeof onCurrentPageChange === 'function') onCurrentPageChange(page);
  };
  const isFirstPage = shownPage === FIRST_PAGE;
  // A page past the last one shows until the page corrects its URL
  const isLastPage = shownPage >= elementCount;
  const goToPreviousPage = () => {
    if (!isFirstPage) showPage(shownPage - 1);
  };
  const goToNextPage = () => {
    if (!isLastPage) showPage(shownPage + 1);
  };

  return (
    <nav className="pagination" aria-label={PAGINATION_LABEL}>
      <button
        type="button"
        className="pagination-button previous-page"
        aria-label={PREVIOUS_PAGE_LABEL}
        aria-disabled={isFirstPage}
        onClick={goToPreviousPage}
      >
        <Arrow path={PREVIOUS_ARROW_PATH} />
      </button>
      {pageItems.map((pageItem, index) => {
        if (pageItem === PAGE_GAP) {
          // Two gaps can show, so the position tells them apart.
          // eslint-disable-next-line @eslint-react/no-array-index-key -- see above
          return <span key={`gap-${index}`} className="pagination-gap">{PAGE_GAP}</span>;
        }
        if (pageItem === shownPage) {
          return (
            <button key={pageItem} type="button" className="pagination-button current-page" aria-current="page">
              {pageItem}
            </button>
          );
        }
        return (
          <button key={pageItem} type="button" className="pagination-button" onClick={() => showPage(pageItem)}>
            {pageItem}
          </button>
        );
      })}
      <button
        type="button"
        className="pagination-button next-page"
        aria-label={NEXT_PAGE_LABEL}
        aria-disabled={isLastPage}
        onClick={goToNextPage}
      >
        <Arrow path={NEXT_ARROW_PATH} />
      </button>
    </nav>
  );
};

export default Pagination;
