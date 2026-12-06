// Constants
import { MEMBER_ROLES, SUSPENDED_STATUS } from './constants';

const ROLE_LIST = Object.values(MEMBER_ROLES);

/**
 * Member that the site shows: what the menu of the account needs, and nothing more.
 *
 * @typedef {Object} Member
 * @property {string} name - Display name, the start of the address when the account has none.
 * @property {boolean} hasDisplayName - Whether the account has a display name of its own, which
 *   its public pedalboards show.
 * @property {string} email - Email address.
 * @property {string} role - One of MEMBER_ROLES.
 */

/**
 * Tells whether a value is a text other than spaces.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is such a text.
 */
const isFilledText = value => typeof value === 'string' && value.trim() !== '';

/**
 * Reads the member of a session that the API gives.
 *
 * @param {unknown} user - User of the session, as `get-session` gives it.
 * @returns {Member | null} The member, or null without a user, without an address, or for a
 *   suspended account. An unknown role reads as a plain member.
 * @example
 * toMember({ name: 'Léa Martin', email: 'lea@example.com', role: 'owner' });
 * // { name: 'Léa Martin', hasDisplayName: true, email: 'lea@example.com', role: 'owner' }
 * toMember({ name: '', email: 'lea@example.com', role: 'admin' });
 * // { name: 'lea', hasDisplayName: false, email: 'lea@example.com', role: 'member' }
 */
const toMember = (user) => {
  const isUsableUser = isFilledText(user?.email) && user.status !== SUSPENDED_STATUS;
  if (!isUsableUser) return null;

  const email = user.email.trim();
  const [addressStart] = email.split('@');
  const hasDisplayName = isFilledText(user.name);
  const name = hasDisplayName ? user.name.trim() : addressStart;
  const role = ROLE_LIST.includes(user.role) ? user.role : MEMBER_ROLES.MEMBER;

  return {
    name, hasDisplayName, email, role
  };
};

export { toMember };
