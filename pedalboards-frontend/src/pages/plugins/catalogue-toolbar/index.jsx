// Dependencies
import { useId } from 'react';

// Components
import SelectMenu from '../../../components/select-menu';

// Constants
import { DEFAULT_ORDER } from '../../../utils/catalogue-query/constants';
import { SORT_LABEL, SORT_OPTIONS } from './constants';

// Utils
import { buildCountLine } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link CatalogueToolbar}.
 *
 * @typedef {Object} CatalogueToolbarProps
 * @property {number} [pluginCount=0] - Number of plugins of the results, on all their pages.
 * @property {number} [page=1] - Page shown.
 * @property {number} [pageCount=0] - Number of pages of the results.
 * @property {boolean} [isNarrowed=false] - Whether a search or a filter narrows the plugins.
 * @property {boolean} [isCountShown=true] - Whether the count line shows, false while the plugins
 *   load or after a failure, when the last count would be out of date. The line keeps its place.
 * @property {string | null} [note] - Line under the count, such as what the results leave out. It
 *   shows whatever `isCountShown`, so that the list does not move once the plugins are there.
 * @property {string} [order] - Sort of the catalogue, one of SORT_OPTIONS.
 * @property {(order: string) => void} [onOrderChange] - Called with the sort picked.
 * @property {import('react').ReactNode} [children] - Other controls, before the sort, such as the
 *   button of the filters on a phone.
 */

/**
 * Bar above the plugin cards: the count line, such as "50 plugins in the library, page 1 of 5", with
 * a note under it if any, and the menu of the sorts, named by its visible "Sort by" label.
 *
 * @param {CatalogueToolbarProps} props
 */
const CatalogueToolbar = ({
  pluginCount = 0,
  page = 1,
  pageCount = 0,
  isNarrowed = false,
  isCountShown = true,
  note = null,
  order = DEFAULT_ORDER,
  onOrderChange,
  children
}) => {
  const sortLabelId = useId();
  const { count, text } = buildCountLine({
    pluginCount, page, pageCount, isNarrowed
  });

  return (
    <div className="catalogue-toolbar">
      <div className="catalogue-summary">
        <p className="catalogue-count">
          {isCountShown && (
            <>
              <strong>{count}</strong>
              {` ${text}`}
            </>
          )}
        </p>
        {note && <p className="catalogue-note">{note}</p>}
      </div>
      <div className="catalogue-toolbar-controls">
        {children}
        <div className="catalogue-sort">
          <span id={sortLabelId} className="catalogue-sort-label">{SORT_LABEL}</span>
          <SelectMenu
            options={SORT_OPTIONS}
            value={order}
            onChange={onOrderChange}
            title={SORT_LABEL}
            labelledBy={sortLabelId}
          />
        </div>
      </div>
    </div>
  );
};

export default CatalogueToolbar;
