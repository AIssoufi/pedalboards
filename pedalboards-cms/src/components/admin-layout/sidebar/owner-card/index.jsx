// Dependencies
import { useLocation } from 'react-router';

// Components
import LineIcon from '../../../line-icon';

// Hooks
import useSignedInOwner from './hooks/useSignedInOwner';

// Constants
import {
  CHECKING_TEXT,
  NO_EMAIL_TEXT,
  OWNER_ROLE_TEXT,
  OWNER_STATUS,
  SIGN_IN_AGAIN_TEXT,
  UNCONFIRMED_TEXT
} from './constants';
import { LINE_ICONS } from '../../../line-icon/constants';

// Utils
import { toInitials } from './utils';

// Style
import './style.scss';

/**
 * @typedef {Object} OwnerAvatarProps
 * @property {string} [initials=''] - Initials of the owner; a person icon stands in without them.
 * @property {string} [iconPath] - Icon to show in place of the initials.
 */

/**
 * Round badge of the card, with the initials of the owner or an icon. Screen readers skip it:
 * the text of the card says the same.
 *
 * @param {OwnerAvatarProps} props
 * @returns {import('react').ReactElement} The badge.
 */
const OwnerAvatar = ({ initials = '', iconPath = LINE_ICONS.person }) => (
  <span className="owner-card-avatar" aria-hidden="true">
    {initials || <LineIcon path={iconPath} />}
  </span>
);

/**
 * Card of the side bar that tells who is signed in, as the token of Cloudflare Access tells the
 * API: the initials and the email of the owner, and their role. When the API cannot confirm the
 * session, it offers to load the page again, which goes through the login of Access when the
 * session ended.
 *
 * @returns {import('react').ReactElement} The card.
 */
const OwnerCard = () => {
  const { status, email } = useSignedInOwner();
  const { pathname, search } = useLocation();

  if (status === OWNER_STATUS.CHECKING) {
    return (
      <div className="owner-card" aria-busy="true">
        <OwnerAvatar />
        <p className="owner-card-checking">{CHECKING_TEXT}</p>
      </div>
    );
  }

  if (status === OWNER_STATUS.UNCONFIRMED) {
    return (
      <div className="owner-card">
        <OwnerAvatar iconPath={LINE_ICONS.warning} />
        <div className="owner-card-text">
          <p className="owner-card-name">{UNCONFIRMED_TEXT}</p>
          <a className="owner-card-sign-in" href={`${pathname}${search}`}>{SIGN_IN_AGAIN_TEXT}</a>
        </div>
      </div>
    );
  }

  const name = email || NO_EMAIL_TEXT;

  return (
    <div className="owner-card">
      <OwnerAvatar initials={toInitials(email)} />
      <div className="owner-card-text">
        <p className="owner-card-name" title={name}>{name}</p>
        <p className="owner-card-role">{OWNER_ROLE_TEXT}</p>
      </div>
    </div>
  );
};

export default OwnerCard;
