// Dependencies
import { useId } from 'react';

// Style
import './style.scss';

/**
 * @typedef {object} ChoiceGroupProps
 * @property {string} [title=''] - Name of the group, such as "Price".
 * @property {string} [hint=''] - Help under the choices, which describes the group.
 * @property {import('react').ReactNode} [children] - Checkboxes or radios of the group.
 */

/**
 * Group of checkboxes or radios in a card of the plugin form, named by its title and described
 * by its hint.
 *
 * @param {ChoiceGroupProps} props
 * @returns {import('react').ReactElement} The group.
 */
const ChoiceGroup = ({ title = '', hint = '', children = null }) => {
  const hintId = useId();
  const hasHint = hint !== '';

  return (
    <fieldset className="choice-group" aria-describedby={hasHint ? hintId : undefined}>
      <legend>{title}</legend>
      {children}
      {hasHint && <p id={hintId} className="choice-group-hint">{hint}</p>}
    </fieldset>
  );
};

export default ChoiceGroup;
