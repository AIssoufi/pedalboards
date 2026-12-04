// Dependencies
import { useId } from 'react';

// Utils
import {
  buildRangeText, formatControlValue, readSliderValue, toKnobStyle
} from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link ControlTile}.
 *
 * @typedef {Object} ControlTileProps
 * @property {import('../utils').Control} control - Control of the plugin.
 * @property {number} value - Value of the control.
 * @property {(value: number) => void} [onChange] - Called with the new value when the slider moves.
 */

/**
 * Tile of one control of a plugin: a knob drawn as an arc, the value, then a slider named by the
 * control, which its bounds and default describe. The knob and the value repeat the slider for
 * the eye, so screen readers skip them.
 *
 * @param {ControlTileProps} props
 */
const ControlTile = ({ control, value, onChange }) => {
  const rangeId = useId();
  const {
    name, min, max, step
  } = control;

  const handleChange = (event) => {
    if (typeof onChange === 'function') onChange(readSliderValue({ text: event.target.value, fallback: value }));
  };

  return (
    <li className="control-tile">
      <span className="control-knob" aria-hidden="true" style={toKnobStyle({ value, min, max })}>
        <span className="control-knob-cap" />
      </span>
      <span className="control-value" aria-hidden="true">{formatControlValue({ value, step })}</span>
      <label className="control-label">
        <span className="control-name">{name}</span>
        <input
          className="control-slider"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-describedby={rangeId}
          onChange={handleChange}
        />
      </label>
      <span className="control-range" id={rangeId}>{buildRangeText(control)}</span>
    </li>
  );
};

export default ControlTile;
