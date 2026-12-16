// Dependencies
import { useState } from 'react';

// Components
import MenuIcon from '../menu-icon';
import MenuLink from '../menu-link';

// Hooks
import useMenu from '../hooks/useMenu';
import usePendingReviewCount from '../hooks/usePendingReviewCount';

// Constants
import {
  CHEVRON_PATH,
  CHEVRON_SIZE,
  MENU_BUTTON_LABEL_START,
  MENU_ID,
  MENU_LABEL,
  ROLE_LABELS,
  SIGN_OUT_ERROR,
  SIGN_OUT_ICON_PATH,
  SIGN_OUT_LABEL
} from '../constants';
import { MEMBER_ROLES } from '../../../../redux/account/constants';

// Utils
import { getMenuItems } from '../utils';
import { toInitials } from '../../../../utils/initials';

/**
 * Props of {@link MemberMenu}.
 *
 * @typedef {Object} MemberMenuProps
 * @property {import('../../../../redux/account/utils').Member} [member] - Member signed in.
 *   Nothing shows without one.
 * @property {string|null} [adminOrigin=null] - Address of the admin, whose pages the menu opens:
 *   the admin for the owner, the author space for a member or an author; empty or null where the
 *   admin is not deployed.
 * @property {() => Promise<boolean>} [onSignOut] - Ends the session, and tells whether it ended.
 */

/**
 * Menu of the member signed in: a button with their initials, which opens their name, their
 * address, their role, the items of their role, and Sign out. It works with the keyboard as the
 * menu button pattern asks (see `useMenu`). When the session cannot end, the menu stays open with
 * a message. Must be rendered inside a router.
 *
 * @param {MemberMenuProps} props
 */
const MemberMenu = ({ member, adminOrigin = null, onSignOut }) => {
  const {
    isOpen, buttonRef, menuRef, onButtonClick, onButtonKeyDown, onMenuKeyDown, close
  } = useMenu();
  const [hasSignOutFailed, setHasSignOutFailed] = useState(false);
  const isOwner = member?.role === MEMBER_ROLES.OWNER;
  // Read again each time the owner opens the menu
  const pendingCount = usePendingReviewCount({ isEnabled: isOpen && isOwner });

  if (!member) return null;

  const { name, email, role } = member;
  const items = getMenuItems({ role, adminOrigin });

  const signOut = async () => {
    setHasSignOutFailed(false);
    const hasEnded = await onSignOut?.();
    if (hasEnded) return;
    setHasSignOutFailed(true);
  };

  const toggle = () => {
    setHasSignOutFailed(false);
    onButtonClick();
  };

  return (
    <div className="account-menu">
      <button
        ref={buttonRef}
        type="button"
        className={isOpen ? 'account-menu-button open' : 'account-menu-button'}
        aria-label={`${MENU_BUTTON_LABEL_START} ${name}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? MENU_ID : undefined}
        onClick={toggle}
        onKeyDown={onButtonKeyDown}
      >
        <span className={isOwner ? 'account-avatar owner' : 'account-avatar'} aria-hidden="true">
          {toInitials(name)}
        </span>
        <MenuIcon path={CHEVRON_PATH} size={CHEVRON_SIZE} className="account-menu-chevron" />
      </button>
      {isOpen && (
        <div className="account-menu-popup">
          <div className="account-menu-identity">
            <p className="account-menu-name">{name}</p>
            <p className="account-menu-email">{email}</p>
            <span className="account-menu-role">{ROLE_LABELS[role]}</span>
          </div>
          {/* Its items take the focus, with the arrows that it listens to */}
          {/* eslint-disable-next-line jsx-a11y-x/interactive-supports-focus */}
          <div
            ref={menuRef}
            id={MENU_ID}
            role="menu"
            aria-label={MENU_LABEL}
            className="account-menu-list"
            onKeyDown={onMenuKeyDown}
          >
            {items.map(({
              id, label, iconPath, to, href, showsPendingCount
            }) => (
              <MenuLink
                key={id}
                label={label}
                iconPath={iconPath}
                to={to}
                href={href}
                count={showsPendingCount ? pendingCount : undefined}
                onSelect={close}
              />
            ))}
            <div role="separator" className="account-menu-separator" />
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="account-menu-item"
              onClick={signOut}
            >
              <MenuIcon path={SIGN_OUT_ICON_PATH} />
              {SIGN_OUT_LABEL}
            </button>
          </div>
          {hasSignOutFailed && <p role="alert" className="account-menu-error">{SIGN_OUT_ERROR}</p>}
        </div>
      )}
    </div>
  );
};

export default MemberMenu;
