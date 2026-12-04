// Components
import HeartIcon from '../../heart-icon';

// Utils
import { buildFavouriteButtonName } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link FavouriteButton}.
 *
 * @typedef {Object} FavouriteButtonProps
 * @property {string} [title=''] - Title of the plugin, which names the button.
 * @property {boolean} [isFavourite=false] - Whether the plugin is a favourite: the button is then
 *   pressed and its heart filled.
 * @property {() => void} [onToggle] - Called on a click, to add the plugin to the favourites or to
 *   remove it.
 */

/**
 * Toggle button of a card that keeps its plugin among the favourites: its name stays the same,
 * such as "Favourite abGate", and its pressed state tells whether the plugin is one.
 *
 * @param {FavouriteButtonProps} props
 */
const FavouriteButton = ({ title = '', isFavourite = false, onToggle }) => (
  <button
    type="button"
    className="favourite-button"
    aria-label={buildFavouriteButtonName(title)}
    aria-pressed={isFavourite === true}
    onClick={() => {
      if (typeof onToggle === 'function') onToggle();
    }}
  >
    <HeartIcon className="favourite-button-heart" />
  </button>
);

export default FavouriteButton;
