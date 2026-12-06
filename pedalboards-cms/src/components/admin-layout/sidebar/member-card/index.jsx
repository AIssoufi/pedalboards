// Components
import LineIcon from '../../../line-icon';

// Constants
import { LINE_ICONS } from '../../../line-icon/constants';
import { NO_NAME_TEXT } from './constants';

// Utils
import { buildSettingsAddress, readCardName, toSettingsLabel } from './utils';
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
 * @property {string} [siteUrl=''] - Address of the site, whose account settings the card opens.
 */

/**
 * Card of the side bar that tells who is signed in: the initials of the member, or a person icon
 * without them, their name, and their role. It opens the account settings of the site, where the
 * member renames themself or connects GitHub or Google, and stays a plain card without the address
 * of the site. The badge is hidden from screen readers: the text of the card says the same.
 *
 * @param {MemberCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const MemberCard = ({ member = null, siteUrl = '' }) => {
  const identity = readCardName(member);
  const name = identity || NO_NAME_TEXT;
  const initials = toInitials(identity);
  const roleText = toRoleText(member?.role);
  const settingsAddress = buildSettingsAddress(siteUrl);

  const content = (
    <>
      <span className="member-card-avatar" aria-hidden="true">
        {initials || <LineIcon path={LINE_ICONS.person} />}
      </span>
      <span className="member-card-text">
        <span className="member-card-name" title={name}>{name}</span>
        {roleText && <span className="member-card-role">{roleText}</span>}
      </span>
    </>
  );

  if (!settingsAddress) return <div className="member-card">{content}</div>;

  return (
    <a className="member-card member-card-link" href={settingsAddress} aria-label={toSettingsLabel({ name, roleText })}>
      {content}
    </a>
  );
};

export default MemberCard;
