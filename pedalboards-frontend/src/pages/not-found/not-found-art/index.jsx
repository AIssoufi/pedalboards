// Components
import { GhostPedal } from '../../../components';

// Constants
import { GHOST_PEDAL_TONES } from '../../../components/ghost-pedal/constants';
import { PEDAL_KNOB_COUNT, PEDAL_LABEL, PEDAL_NAME } from '../constants';

// Style
import './style.scss';

/**
 * Drawing of the missing page: an unlit pedal marked 404, whose cable hangs unplugged beside it.
 * Screen readers skip it: the heading of the page says what it means.
 */
const NotFoundArt = () => (
  <div className="not-found-art" aria-hidden="true">
    <GhostPedal
      className="not-found-pedal"
      tone={GHOST_PEDAL_TONES.STRONG}
      knobCount={PEDAL_KNOB_COUNT}
      label={PEDAL_LABEL}
      name={PEDAL_NAME}
    />
    <div className="not-found-cable">
      <span className="not-found-plug" />
      <span className="not-found-cable-line" />
      <span className="not-found-cable-end" />
    </div>
  </div>
);

export default NotFoundArt;
