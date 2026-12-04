// Constants
import { COMPARE_LABEL } from '../constants';

// Utils
import { buildCompareCheckboxName } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link CompareCheckbox}.
 *
 * @typedef {Object} CompareCheckboxProps
 * @property {string} [title=''] - Title of the plugin, which completes the name of the checkbox
 *   for screen readers.
 * @property {boolean} [isChecked=false] - Whether the plugin is in the compare selection.
 * @property {() => void} [onToggle] - Called on a change, to add the plugin to the selection or
 *   to remove it.
 */

/**
 * Checkbox of a card that adds its plugin to the compare selection. It shows "Compare", and screen
 * readers, which meet one per card, read its name with the title of the plugin, such as "Compare
 * abGate", which starts with the visible label so that voice control finds it.
 *
 * @param {CompareCheckboxProps} props
 */
const CompareCheckbox = ({ title = '', isChecked = false, onToggle }) => (
  <label className="compare-checkbox">
    <input
      type="checkbox"
      className="compare-checkbox-input"
      aria-label={buildCompareCheckboxName(title)}
      checked={isChecked === true}
      onChange={() => {
        if (typeof onToggle === 'function') onToggle();
      }}
    />
    {COMPARE_LABEL}
  </label>
);

export default CompareCheckbox;
