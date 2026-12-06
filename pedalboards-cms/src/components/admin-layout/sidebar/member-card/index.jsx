// Components
import LineIcon from '../../../line-icon';

// Constants
import { LINE_ICONS } from '../../../line-icon/constants';
import { NO_NAME_TEXT } from './constants';

// Utils
import { readCardName } from './utils';
import { toInitials } from '../../../../utils/initials';
import { toRoleText } from '../../../../utils/roles';

// Style
import './style.scss';

/**
 * @typedef {Object} SignedInMember
 * @property {string} [id] - Id of their account.
 * @property {string} [email] - Their email.
 * @property {string} [name] - Their display name, empty until they set one.
 * @property {string} [role] - Their role: `owner`, `author` or `member`.
 */

/**
 * @typedef {Object} MemberCardProps
 * @property {SignedInMember | null} [member] - The signed-in member, as the API gives them.
 */

/**
 * Card of the side bar that tells who is signed in: the initials of the member, or a person icon
 * without them, their name, and their role. The badge is hidden from screen readers: the text of
 * the card says the same.
 *
 * @param {MemberCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const MemberCard = ({ member = null }) => {
  const identity = readCardName(member);
  const name = identity || NO_NAME_TEXT;
  const initials = toInitials(identity);
  const roleText = toRoleText(member?.role);

  return (
    <div className="member-card">
      <span className="member-card-avatar" aria-hidden="true">
        {initials || <LineIcon path={LINE_ICONS.person} />}
      </span>
      <div className="member-card-text">
        <p className="member-card-name" title={name}>{name}</p>
        {roleText && <p className="member-card-role">{roleText}</p>}
      </div>
    </div>
  );
};

export default MemberCard;
