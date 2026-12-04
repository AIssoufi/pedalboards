// Components
import EmptySlotArt from '../empty-slot-art';
import StatePanel from '../../state-panel';

// Constants
import {
  CLEAR_ALL_CHANGES,
  CLEAR_FILTERS_TEXT,
  CROSS_ICON_PATH,
  CROSS_ICON_SIZE,
  FILTER_ICON_PATHS,
  FILTERS_HELP_TEXT,
  FILTERS_TITLE,
  ICON_VIEW_BOX,
  NO_RESULT_BADGE,
  REMOVE_FILTER_LABEL
} from '../constants';

// Style
import './style.scss';

// Each change ignored without a handler
const ignoreChange = () => {};

/**
 * Props of {@link NoFilterResult}.
 *
 * @typedef {Object} NoFilterResultProps
 * @property {import('../utils').ActiveFilter[]} [filters=[]] - Filters on, each shown as a chip.
 * @property {(changes: Object) => void} [onQueryChange] - Called with the changes of the query of
 *   an action: one filter less, or none at all.
 */

/**
 * State of filters that match no plugin: a chip for each filter on, whose cross removes it, and a
 * button that clears them all.
 *
 * @param {NoFilterResultProps} props
 */
const NoFilterResult = ({ filters = [], onQueryChange = ignoreChange }) => {
  const filterList = Array.isArray(filters) ? filters : [];

  return (
    <StatePanel
      art={<EmptySlotArt iconPaths={FILTER_ICON_PATHS} />}
      badge={NO_RESULT_BADGE}
      title={FILTERS_TITLE}
      text={FILTERS_HELP_TEXT}
    >
      {filterList.length > 0 && (
        <ul className="no-filter-result-chips">
          {filterList.map(({ key, label, changes }) => (
            <li key={key}>
              <button
                className="no-filter-result-chip"
                type="button"
                aria-label={`${REMOVE_FILTER_LABEL} ${label}`}
                onClick={() => onQueryChange(changes)}
              >
                {label}
                <svg
                  width={CROSS_ICON_SIZE}
                  height={CROSS_ICON_SIZE}
                  viewBox={ICON_VIEW_BOX}
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d={CROSS_ICON_PATH} />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button className="no-filter-result-clear" type="button" onClick={() => onQueryChange(CLEAR_ALL_CHANGES)}>
        {CLEAR_FILTERS_TEXT}
      </button>
    </StatePanel>
  );
};

export default NoFilterResult;
