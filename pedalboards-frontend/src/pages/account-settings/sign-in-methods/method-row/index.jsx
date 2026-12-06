// Style
import './style.scss';

/**
 * Props of {@link MethodRow}.
 *
 * @typedef {Object} MethodRowProps
 * @property {import('react').ReactNode} [icon] - Mark of the method, hidden from screen readers.
 * @property {string} [label=''] - Name of the method, such as "GitHub".
 * @property {string} [detail=''] - Its state, such as "Connected".
 * @property {import('react').ReactNode} [action] - Its button, or a note.
 */

/**
 * Row of a sign-in method: its mark, its name, its state and its action.
 *
 * @param {MethodRowProps} props
 */
const MethodRow = ({
  icon, label = '', detail = '', action
}) => (
  <li className="method-row">
    <span className="method-row-icon" aria-hidden="true">{icon}</span>
    <div className="method-row-text">
      <p className="method-row-label">{label}</p>
      {detail && <p className="method-row-detail">{detail}</p>}
    </div>
    {action && <div className="method-row-action">{action}</div>}
  </li>
);

export default MethodRow;
