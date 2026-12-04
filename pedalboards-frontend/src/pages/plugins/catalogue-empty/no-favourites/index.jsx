// Components
import EmptySlotArt from '../empty-slot-art';
import StatePanel from '../../state-panel';

// Constants
import {
  FAVOURITES_HELP_TEXT,
  FAVOURITES_TITLE,
  HEART_ICON_PATHS,
  NO_FAVOURITE_BADGE,
  SHOW_ALL_CHANGES,
  SHOW_ALL_TEXT
} from '../constants';

// Style
import './style.scss';

// Each change ignored without a handler
const ignoreChange = () => {};

/**
 * Props of {@link NoFavourites}.
 *
 * @typedef {Object} NoFavouritesProps
 * @property {(changes: Object) => void} [onQueryChange] - Called with the changes of the query
 *   that turn the "Favourites only" switch off.
 */

/**
 * State of the favourites only while there is none: it says how to keep a plugin, and shows all
 * the plugins again.
 *
 * @param {NoFavouritesProps} props
 */
const NoFavourites = ({ onQueryChange = ignoreChange }) => (
  <StatePanel
    art={<EmptySlotArt iconPaths={HEART_ICON_PATHS} />}
    badge={NO_FAVOURITE_BADGE}
    title={FAVOURITES_TITLE}
    text={FAVOURITES_HELP_TEXT}
  >
    <button className="no-favourites-show-all" type="button" onClick={() => onQueryChange(SHOW_ALL_CHANGES)}>
      {SHOW_ALL_TEXT}
    </button>
  </StatePanel>
);

export default NoFavourites;
