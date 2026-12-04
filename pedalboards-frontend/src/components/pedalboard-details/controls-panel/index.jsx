// Dependencies
import { useId, useMemo, useState } from 'react';

// Components
import ControlTile from './control-tile';

// Constants
import { PANEL_TITLE, RESET_TEXT } from './constants';

// Utils
import { toControls, toDefaultValues } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link ControlsPanel}.
 *
 * @typedef {Object} ControlsPanelProps
 * @property {Array<Object>} [controlPorts=[]] - Control ports of the plugin, one control each.
 *   Entries that are not objects are skipped, and missing fields take a fallback (see
 *   `toControls`).
 */

/**
 * Panel of the controls of a plugin: one tile by control port, each with its slider, and a button
 * that puts every control back to its default. The values stay in the page, as nothing plays the
 * plugin. Hidden when the plugin has no control port. Give it the id of the plugin as its key, so
 * that another plugin starts from its own defaults.
 *
 * @param {ControlsPanelProps} props
 */
const ControlsPanel = ({ controlPorts = [] }) => {
  const titleId = useId();
  const controls = useMemo(() => toControls(controlPorts), [controlPorts]);
  const [values, setValues] = useState(() => toDefaultValues(controls));

  if (controls.length === 0) return null;

  const changeValue = ({ index, value }) => {
    setValues(current => current.map((currentValue, valueIndex) => (valueIndex === index ? value : currentValue)));
  };

  return (
    <section className="controls-panel" aria-labelledby={titleId}>
      <div className="controls-panel-head">
        <h2 id={titleId}>{PANEL_TITLE}</h2>
        <button className="controls-panel-reset" type="button" onClick={() => setValues(toDefaultValues(controls))}>
          {RESET_TEXT}
        </button>
      </div>
      <ul className="controls-panel-list">
        {controls.map((control, index) => (
          <ControlTile
            key={control.key}
            control={control}
            value={values[index] ?? control.defaultValue}
            onChange={value => changeValue({ index, value })}
          />
        ))}
      </ul>
    </section>
  );
};

export default ControlsPanel;
