// Components
import { GhostPedal } from '../../../../components';

// Constants
import {
  GHOST_PEDAL_LABEL,
  LEFT_PEDAL_KNOB_COUNT,
  RIGHT_PEDAL_KNOB_COUNT,
  SLOT_ICON_SIZE,
  SLOT_ICON_VIEW_BOX
} from './constants';

// Style
import './style.scss';

/**
 * Props of {@link EmptySlotArt}.
 *
 * @typedef {Object} EmptySlotArtProps
 * @property {string[]} [iconPaths=[]] - Lines of the icon in the slot, drawn in 24 by 24.
 */

/**
 * Drawing of an empty list: two unlit pedals cabled to an empty slot, dashed in amber, whose icon
 * says what found nothing. The state panel hides it from screen readers.
 *
 * @param {EmptySlotArtProps} props
 */
const EmptySlotArt = ({ iconPaths = [] }) => {
  const paths = Array.isArray(iconPaths) ? iconPaths : [];

  return (
    <div className="empty-slot-art">
      <GhostPedal className="empty-slot-pedal" knobCount={LEFT_PEDAL_KNOB_COUNT} label={GHOST_PEDAL_LABEL} />
      <span className="empty-slot-cable" />
      <span className="empty-slot">
        <svg
          className="empty-slot-icon"
          width={SLOT_ICON_SIZE}
          height={SLOT_ICON_SIZE}
          viewBox={SLOT_ICON_VIEW_BOX}
          focusable="false"
        >
          {paths.map(path => <path key={path} d={path} />)}
        </svg>
      </span>
      <span className="empty-slot-cable" />
      <GhostPedal className="empty-slot-pedal" knobCount={RIGHT_PEDAL_KNOB_COUNT} label={GHOST_PEDAL_LABEL} />
    </div>
  );
};

export default EmptySlotArt;
