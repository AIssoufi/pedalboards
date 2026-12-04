// Utils
import { buildGhostPedalClassName, toKnobCount } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link GhostPedal}.
 *
 * @typedef {Object} GhostPedalProps
 * @property {number} [knobCount=2] - Number of knobs at its top, up to 4.
 * @property {string} [label=''] - Text of the plate in its middle, such as "API".
 * @property {string} [name=''] - Name printed at its foot.
 * @property {string} [tone='faint'] - One of GHOST_PEDAL_TONES: faint beside an empty slot,
 *   strong for the pedal that lost its connection or its page.
 * @property {string} [className] - Class that sets its width, from which every part scales.
 */

/**
 * Unlit pedal drawn in CSS, which illustrates the empty and error states: knobs, a plate, an LED
 * off, a footswitch and a jack on each side, in the grey of the theme. Screen readers skip it:
 * the state that shows it says what it means.
 *
 * @param {GhostPedalProps} props
 */
const GhostPedal = ({
  knobCount, label = '', name = '', tone, className
}) => {
  const knobs = Array.from({ length: toKnobCount(knobCount) }, (_, index) => index);

  return (
    <div className={buildGhostPedalClassName({ tone, className })} aria-hidden="true">
      <div className="ghost-pedal-body">
        <div className="ghost-pedal-knobs">
          {knobs.map(index => <span key={index} className="ghost-pedal-knob" />)}
        </div>
        <span className="ghost-pedal-plate">{label}</span>
        <span className="ghost-pedal-led" />
        <span className="ghost-pedal-footswitch" />
        <span className="ghost-pedal-name">{name}</span>
      </div>
    </div>
  );
};

export default GhostPedal;
