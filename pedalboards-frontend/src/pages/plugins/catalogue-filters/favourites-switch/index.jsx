// Components
import HeartIcon from '../../../../components/heart-icon';

// Constants
import { FAVOURITES_ONLY_LABEL } from '../constants';

// Style
import './style.scss';

/**
 * Props of {@link FavouritesSwitch}.
 *
 * @typedef {Object} FavouritesSwitchProps
 * @property {boolean} [isOn=false] - Whether the catalogue lists the favourites only.
 * @property {(isOn: boolean) => void} [onChange] - Called with the new state of the switch.
 */

/**
 * Switch that lists the favourites only: a native checkbox with the role of a switch, so that
 * screen readers read it as on or off, drawn as a track and a knob.
 *
 * @param {FavouritesSwitchProps} props
 */
const FavouritesSwitch = ({ isOn = false, onChange }) => (
  <label className="favourites-switch">
    <span className="favourites-switch-label">
      <HeartIcon className="favourites-switch-heart" />
      {FAVOURITES_ONLY_LABEL}
    </span>
    <input
      type="checkbox"
      role="switch"
      className="favourites-switch-input"
      checked={isOn === true}
      onChange={(event) => {
        if (typeof onChange === 'function') onChange(event.target.checked);
      }}
    />
  </label>
);

export default FavouritesSwitch;
