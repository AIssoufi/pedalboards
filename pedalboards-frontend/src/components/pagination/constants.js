/** Item of the page list that stands for the pages it hides. */
export const PAGE_GAP = '...';

/**
 * Fewest pages a gap hides: a gap in place of a single page takes as much room as that page, so
 * the page is shown instead.
 */
export const MIN_PAGES_IN_GAP = 2;

/** Name of the navigation, which tells it apart from the main one. */
export const PAGINATION_LABEL = 'Pagination';

/** Name of the button that shows the page before, which shows only an arrow. */
export const PREVIOUS_PAGE_LABEL = 'Previous page';

/** Name of the button that shows the page after, which shows only an arrow. */
export const NEXT_PAGE_LABEL = 'Next page';

/** Side of the arrows, in pixels. */
export const ARROW_SIZE = 20;

/** Box of the arrows, drawn in 24 by 24 as the other line icons of the design. */
export const ARROW_VIEW_BOX = '0 0 24 24';

/** Arrow of the button of the page before. */
export const PREVIOUS_ARROW_PATH = 'm15 18-6-6 6-6';

/** Arrow of the button of the page after. */
export const NEXT_ARROW_PATH = 'm9 18 6-6-6-6';
