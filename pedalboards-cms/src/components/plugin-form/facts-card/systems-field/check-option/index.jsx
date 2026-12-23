// Style
import './style.scss';

/**
 * @typedef {object} CheckOptionProps
 * @property {string} [label=''] - Name of the choice, such as "Linux".
 * @property {boolean} [isChecked=false] - Whether it is checked.
 * @property {() => void} [onToggle] - Called when it is checked or unchecked.
 */

/**
 * Checkbox with its label, both in one target 44 px high.
 *
 * @param {CheckOptionProps} props
 * @returns {import('react').ReactElement} The checkbox in its label.
 */
const CheckOption = ({ label = '', isChecked = false, onToggle }) => {
  const handleChange = () => {
    if (typeof onToggle === 'function') onToggle();
  };

  return (
    <label className="check-option">
      <input type="checkbox" checked={isChecked === true} onChange={handleChange} />
      {label}
    </label>
  );
};

export default CheckOption;
