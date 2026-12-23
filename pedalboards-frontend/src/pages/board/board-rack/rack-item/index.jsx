// Components
import GhostPedal from '../../../../components/ghost-pedal';

// Constants
import { GHOST_PEDAL_TONES } from '../../../../components/ghost-pedal/constants';
import {
  ADD_ICON_PATH, ADDED_ICON_PATH, DRAWN_KNOB_COUNT, RACK_ICON_SIZE, RACK_ICON_VIEW_BOX
} from './constants';

// Utils
import { toPluginCategories } from '../../../../utils/plugin-categories';
import { getPluginTitle } from '../../../../utils/plugin-title';
import { isNonBlankText } from '../../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link RackItem}.
 *
 * @typedef {Object} RackItemProps
 * @property {Object} [plugin] - Plugin of the item, as the API gives it.
 * @property {boolean} [isOnBoard=false] - Whether the chain holds the plugin.
 * @property {(plugin: { id: string, title: string }) => void} [onToggle] - Called with the id and
 *   the title of the plugin by its button, to add it to the chain or take it out.
 */

/**
 * Plugin of the rack: its picture, its title and its first category, and a button that adds it at
 * the end of the chain. The button stays pressed, with a tick, while the chain holds the plugin,
 * and takes it out again.
 *
 * @param {RackItemProps} props
 */
const RackItem = ({ plugin, isOnBoard = false, onToggle }) => {
  const title = getPluginTitle(plugin);
  const [category] = toPluginCategories(plugin?.categories);
  const pictureUrl = [plugin?.thumbnailUrl, plugin?.screenshotUrl].find(isNonBlankText);

  return (
    <li className="rack-item">
      <span className="rack-item-picture">
        {/* The title beside it names the plugin */}
        {pictureUrl
          ? <img src={pictureUrl} alt="" loading="lazy" />
          : <GhostPedal className="rack-item-drawn" tone={GHOST_PEDAL_TONES.STRONG} knobCount={DRAWN_KNOB_COUNT} />}
      </span>
      <span className="rack-item-names">
        <span className="rack-item-title">{title}</span>
        {category && <span className="rack-item-category">{category}</span>}
      </span>
      <button
        type="button"
        className="rack-item-add"
        aria-label={`Add ${title} to the chain`}
        aria-pressed={isOnBoard === true}
        onClick={() => {
          if (typeof onToggle === 'function') onToggle({ id: plugin?._id, title });
        }}
      >
        <svg width={RACK_ICON_SIZE} height={RACK_ICON_SIZE} viewBox={RACK_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
          <path d={isOnBoard ? ADDED_ICON_PATH : ADD_ICON_PATH} />
        </svg>
      </button>
    </li>
  );
};

export default RackItem;
