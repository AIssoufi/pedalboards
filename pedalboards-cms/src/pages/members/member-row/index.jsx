// Components
import { LineIcon, StatusPill } from '../../../components';

// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { OWN_ROW_TEXT } from '../constants';

// Style
import './style.scss';

/**
 * Props of MemberRow.
 *
 * @typedef {Object} MemberRowProps
 * @property {import('../utils').MemberRow | null} [row] - The member.
 * @property {boolean} [isChanging=false] - Whether a change of this member waits for its answer.
 * @property {(params: { row: Object, action: import('../utils').MemberAction }) => void} [onAction]
 *   - Called with the action clicked.
 */

/**
 * Row of the members table: who the member is, their role, their boards and plugins, their
 * status, and the actions on their role and status. The row of the owner has no action.
 *
 * @param {MemberRowProps} props
 * @returns {import('react').ReactElement | null} The row, or nothing without one.
 */
const MemberRow = ({ row = null, isChanging = false, onAction }) => {
  if (!row) return null;

  const {
    name, initials, detail, roleText, boardCount, pluginCount, statusPill, isOwner, roleAction, statusAction
  } = row;
  // Keyed by what they change, so that a button keeps the focus when its text changes after a click
  const actions = [{ key: 'role', action: roleAction }, { key: 'status', action: statusAction }]
    .filter(({ action }) => action);

  const handleAction = (action) => {
    if (typeof onAction === 'function') onAction({ row, action });
  };

  return (
    <tr className="member-row" aria-busy={isChanging}>
      <th scope="row">
        <div className="member-row-identity">
          <span className="member-row-avatar" aria-hidden="true">
            {initials || <LineIcon path={LINE_ICONS.person} />}
          </span>
          <div>
            <span className="member-row-name">{name}</span>
            <span className="member-row-detail">{detail}</span>
          </div>
        </div>
      </th>
      <td>{roleText}</td>
      <td className="member-row-count">{boardCount}</td>
      <td className="member-row-count">{pluginCount}</td>
      <td><StatusPill label={statusPill.label} tone={statusPill.tone} /></td>
      <td>
        <div className="member-row-actions">
          {isOwner && <span className="member-row-you">{OWN_ROW_TEXT}</span>}
          {actions.map(({ key, action }) => (
            <button
              key={key}
              type="button"
              className="btn member-row-action"
              data-danger={action.isDanger === true}
              aria-label={`${action.text}, ${name}`}
              aria-disabled={isChanging}
              onClick={() => handleAction(action)}
            >
              {action.text}
            </button>
          ))}
        </div>
      </td>
    </tr>
  );
};

export default MemberRow;
