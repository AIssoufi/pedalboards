// Dependencies
import { useId } from 'react';

// Hooks
import useSheetDialog from './hooks/useSheetDialog';

// Constants
import {
  CLOSE_LABEL, CROSS_PATH, FILTERS_LABEL, FUNNEL_PATH, ICON_SIZE, ICON_VIEW_BOX, SHOW_RESULTS_TEXT
} from './constants';

// Utils
import { buildFiltersButtonName } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link FiltersSheet}.
 *
 * @typedef {Object} FiltersSheetProps
 * @property {number} [activeCount=0] - Number of filters on, in a badge of the button.
 * @property {string} [showResultsText='Show results'] - Text of the button that closes the sheet
 *   on the plugins, such as "Show 12 results".
 * @property {import('react').ReactNode} [children] - Filters of the sheet.
 */

/**
 * Line icon of the sheet, of the color of its button. Screen readers skip it.
 *
 * @param {Object} props
 * @param {string} props.path - Path of the icon.
 * @param {string} props.className - Class of the icon.
 */
const SheetIcon = ({ path, className }) => (
  <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
    <path d={path} />
  </svg>
);

/**
 * Filters of the catalogue on a phone: a "Filters" button, with the number of filters on, opens a
 * modal sheet from the bottom of the screen that holds them. Each filter applies at once, and the
 * button at the foot of the sheet closes it on the plugins, as do its cross, Escape and a tap
 * beside it. The focus then goes back to the "Filters" button.
 *
 * @param {FiltersSheetProps} props
 */
const FiltersSheet = ({ activeCount = 0, showResultsText = SHOW_RESULTS_TEXT, children }) => {
  const baseId = useId();
  const dialogId = `${baseId}-sheet`;
  const titleId = `${baseId}-title`;
  const {
    isOpen, triggerRef, dialogRef, open, close, handleDialogKeyDown, handleDialogClick
  } = useSheetDialog();
  const hasActiveFilters = Number.isInteger(activeCount) && activeCount > 0;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="filters-sheet-trigger"
        aria-label={buildFiltersButtonName(activeCount)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={dialogId}
        onClick={open}
      >
        <SheetIcon className="filters-sheet-icon" path={FUNNEL_PATH} />
        {FILTERS_LABEL}
        {hasActiveFilters && <span className="filters-sheet-badge">{activeCount}</span>}
      </button>
      {/* The panel takes the keys and the clicks of the dialog, which reads them for the
          backdrop and Escape */}
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="filters-sheet"
        aria-labelledby={titleId}
        onKeyDown={handleDialogKeyDown}
        onClick={handleDialogClick}
        onClose={() => { if (isOpen) close(); }}
      >
        <div className="filters-sheet-panel">
          <div className="filters-sheet-header">
            <h2 id={titleId} className="filters-sheet-title">{FILTERS_LABEL}</h2>
            <button type="button" className="filters-sheet-close" aria-label={CLOSE_LABEL} onClick={close}>
              <SheetIcon className="filters-sheet-icon" path={CROSS_PATH} />
            </button>
          </div>
          <div className="filters-sheet-body">{children}</div>
          <div className="filters-sheet-footer">
            <button type="button" className="filters-sheet-apply" onClick={close}>{showResultsText}</button>
          </div>
        </div>
      </dialog>
    </>
  );
};

export default FiltersSheet;
