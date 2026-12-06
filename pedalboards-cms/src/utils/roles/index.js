// Constants
import { MY_PLUGINS_PATH, PLUGINS_PATH } from '../admin-paths/constants';
import { AUTHOR_SPACE_ROLES, ROLES } from './constants';

/**
 * A member of the site, as the admin reads them from the API.
 *
 * @typedef {Object} Member
 * @property {string} [id] - Id of the account.
 * @property {string} [role] - Role: owner, author or member.
 */

/**
 * Tells whether a member is the owner, who manages the catalogue.
 *
 * @param {Member | null | undefined} member - Signed-in member.
 * @returns {boolean} Whether they are.
 */
export const isOwner = member => member?.role === ROLES.owner;

/**
 * Tells whether a member works in the author space: a member or an author, who propose plugins.
 *
 * @param {Member | null | undefined} member - Signed-in member.
 * @returns {boolean} Whether they do.
 */
export const usesAuthorSpace = member => AUTHOR_SPACE_ROLES.includes(member?.role);

/**
 * Gives the first page of the admin for a member: the list of the plugins for the owner, their own
 * plugins for anyone else.
 *
 * @param {Member | null | undefined} member - Signed-in member.
 * @returns {string} The address.
 */
export const toHomePath = member => (isOwner(member) ? PLUGINS_PATH : MY_PLUGINS_PATH);
