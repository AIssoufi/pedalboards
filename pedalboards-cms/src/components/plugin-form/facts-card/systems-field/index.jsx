// Components
import CheckOption from './check-option';
import ChoiceGroup from '../choice-group';

// Constants
import { SYSTEMS_TERM } from 'pedalboards-frontend/src/constants/plugin-facts';
import { SYSTEM_ROWS, SYSTEMS_HINT } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} SystemsFieldProps
 * @property {Partial<import('../../../../utils/plugin-facts').SystemChoices>} [choices={}] -
 *   Choice of each system, unchecked for one that is missing.
 * @property {(system: string) => void} [onSystemToggle] - Called with the id of a system checked
 *   or unchecked.
 * @property {(params: { system: string, format: string }) => void} [onFormatToggle] - Called with
 *   a format of a system checked or unchecked.
 */

/**
 * Choice of the systems that a plugin runs on. A checked system shows the formats that exist on
 * it, beside it or, on a phone, under it.
 *
 * @param {SystemsFieldProps} props
 * @returns {import('react').ReactElement} The group of checkboxes.
 */
const SystemsField = ({ choices = {}, onSystemToggle, onFormatToggle }) => {
  const toggleSystem = system => {
    if (typeof onSystemToggle === 'function') onSystemToggle(system);
  };
  const toggleFormat = ({ system, format }) => {
    if (typeof onFormatToggle === 'function') onFormatToggle({ system, format });
  };

  return (
    <ChoiceGroup title={SYSTEMS_TERM} hint={SYSTEMS_HINT}>
      <div className="systems-field">
        {SYSTEM_ROWS.map(({ id: system, name, formats }) => {
          const choice = choices?.[system];
          const isChecked = choice?.isChecked === true;
          const checkedFormats = Array.isArray(choice?.formats) ? choice.formats : [];

          return (
            <div key={system} className="systems-field-row">
              <CheckOption
                label={name}
                isChecked={isChecked}
                onToggle={() => toggleSystem(system)}
              />
              {isChecked && (
                <div className="systems-field-formats" role="group" aria-label={`Formats for ${name}`}>
                  {formats.map(format => (
                    <CheckOption
                      key={format.id}
                      label={format.name}
                      isChecked={checkedFormats.includes(format.id)}
                      onToggle={() => toggleFormat({ system, format: format.id })}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ChoiceGroup>
  );
};

export default SystemsField;
