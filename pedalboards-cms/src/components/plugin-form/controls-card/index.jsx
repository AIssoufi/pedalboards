// Components
import ControlRow from './control-row';
import FormCard from '../form-card';
import LineIcon from '../../line-icon';

// Constants
import { LINE_ICONS } from '../../line-icon/constants';
import {
  ADD_CONTROL_TEXT,
  ADD_ICON_SIZE,
  CONTROLS_CARD,
  CONTROLS_COLUMNS,
  CONTROLS_TABLE_LABEL,
  NO_CONTROLS_TEXT,
  REMOVE_COLUMN
} from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} ControlsCardProps
 * @property {Partial<import('../utils').PortValues>[]} [ports=[]] - Controls of the plugin.
 * @property {string[]} [errors=[]] - Problem of each control, in the same order; empty when none.
 * @property {() => void} [onAdd] - Called by the button that adds a control.
 * @property {(params: { key: number, field: string, value: string }) => void} [onChange] - Called
 *   with a changed field of a control.
 * @property {(key: number) => void} [onRemove] - Called with the key of a removed control.
 */

/**
 * Card of the controls of the plugin: a table with a row for each control, each one a knob on the
 * page of the plugin, and the button that adds one.
 *
 * @param {ControlsCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const ControlsCard = ({
  ports = [], errors = [], onAdd, onChange, onRemove
}) => {
  const rows = Array.isArray(ports) ? ports : [];
  const rowErrors = Array.isArray(errors) ? errors : [];
  const hasControls = rows.length > 0;

  const handleAdd = () => {
    if (typeof onAdd === 'function') onAdd();
  };

  return (
    <FormCard title={CONTROLS_CARD.title} description={CONTROLS_CARD.description}>
      {hasControls ? (
        <div className="controls-card-scroll">
          <table className="controls-card-table" aria-label={CONTROLS_TABLE_LABEL}>
            <thead>
              <tr>
                {CONTROLS_COLUMNS.map(column => <th key={column} scope="col">{column}</th>)}
                <th scope="col"><span className="visually-hidden">{REMOVE_COLUMN}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((port, index) => (
                <ControlRow
                  key={port.key}
                  port={port}
                  number={index + 1}
                  error={rowErrors[index]}
                  onChange={onChange}
                  onRemove={onRemove}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="controls-card-empty">{NO_CONTROLS_TEXT}</p>
      )}
      <button type="button" className="btn controls-card-add" onClick={handleAdd}>
        <LineIcon path={LINE_ICONS.plus} size={ADD_ICON_SIZE} />
        {ADD_CONTROL_TEXT}
      </button>
    </FormCard>
  );
};

export default ControlsCard;
