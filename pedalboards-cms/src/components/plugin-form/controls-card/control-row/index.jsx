// Components
import LineIcon from '../../../line-icon';

// Constants
import { LINE_ICONS } from '../../../line-icon/constants';
import { COLUMN_COUNT, PORT_COLUMNS, REMOVE_ICON_SIZE } from './constants';

// Utils
import { toPortFieldId, toPortProblemField } from '../../utils';

/**
 * @typedef {object} ControlRowProps
 * @property {Partial<import('../../utils').PortValues>} [port={}] - Values of the control.
 * @property {number} [number=1] - Number of the control, from 1, which names its fields.
 * @property {string} [error=''] - Problem of the control, shown under its row.
 * @property {(params: { key: number, field: string, value: string }) => void} [onChange] - Called
 *   with a changed field.
 * @property {(key: number) => void} [onRemove] - Called by the remove button.
 */

/**
 * Row of a control in the table of the controls: its number, its name, its default, min and max
 * in a mono font with a decimal keyboard, and a button that removes it. Its problem shows on a row
 * of its own below, and marks the field it is about.
 *
 * @param {ControlRowProps} props
 * @returns {import('react').ReactElement} The row, and the row of its problem when it has one.
 */
const ControlRow = ({
  port = {}, number = 1, error = '', onChange, onRemove
}) => {
  const { key } = port;
  const hasError = typeof error === 'string' && error !== '';
  const problemField = hasError ? toPortProblemField({ port, error }) : '';
  const errorId = `port-${key}-error`;
  const portName = typeof port.name === 'string' && port.name.trim() !== ''
    ? port.name.trim()
    : `control ${number}`;

  const handleChange = ({ field, value }) => {
    if (typeof onChange === 'function') onChange({ key, field, value });
  };

  const handleRemove = () => {
    if (typeof onRemove === 'function') onRemove(key);
  };

  return (
    <>
      <tr className="control-row">
        <td className="control-row-number">{number}</td>
        {PORT_COLUMNS.map(({ field, name, isNumber }) => {
          const isProblem = field === problemField;

          return (
            <td key={field}>
              <input
                id={toPortFieldId({ key, field })}
                type="text"
                inputMode={isNumber ? 'decimal' : undefined}
                data-mono={isNumber}
                value={typeof port[field] === 'string' ? port[field] : ''}
                placeholder={isNumber ? undefined : name}
                aria-label={`${name} of control ${number}`}
                aria-invalid={isProblem}
                aria-describedby={isProblem ? errorId : undefined}
                onChange={event => handleChange({ field, value: event.target.value })}
              />
            </td>
          );
        })}
        <td>
          <button
            type="button"
            className="btn control-row-remove"
            aria-label={`Remove ${portName}`}
            onClick={handleRemove}
          >
            <LineIcon path={LINE_ICONS.trash} size={REMOVE_ICON_SIZE} />
          </button>
        </td>
      </tr>
      {hasError && (
        <tr className="control-row-problem">
          <td />
          <td id={errorId} colSpan={COLUMN_COUNT - 1}>{error}</td>
        </tr>
      )}
    </>
  );
};

export default ControlRow;
