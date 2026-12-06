// Constants
import {
  COUNT_WORDS, JOINED_FORMAT, ROLE_ACTIONS, STATUS_ACTIONS, STATUS_PILLS
} from './constants';
import { ACCOUNT_STATUSES, ROLES } from '../../utils/roles/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toInitials } from '../../utils/initials';
import { readApiDate } from '../../utils/relative-day';
import { toRoleText } from '../../utils/roles';

/**
 * An action of a row: the text of its button, the change it asks the API for, and the toast it
 * shows once saved.
 *
 * @typedef {Object} MemberAction
 * @property {string} text - Text of the button.
 * @property {{ role: string } | { status: string }} change - Change asked for.
 * @property {string} toast - Toast once saved.
 * @property {boolean} [isDanger] - Whether it is drawn in the color of danger.
 * @property {boolean} [needsReason] - Whether it first asks for a reason, sent to the member.
 */

/**
 * A row of the members table.
 *
 * @typedef {Object} MemberRow
 * @property {string} id - Id of the member.
 * @property {string} name - Display name, or email without one.
 * @property {string} initials - Initials of the avatar.
 * @property {string} detail - Email and the month they joined.
 * @property {string} roleText - Name of their role.
 * @property {number} boardCount - Count of their boards.
 * @property {number} pluginCount - Count of the plugins credited to them.
 * @property {{ label: string, tone: string }} statusPill - Pill of their status.
 * @property {boolean} isOwner - Whether it is the owner, who never changes here.
 * @property {MemberAction | null} roleAction - Action on their role.
 * @property {MemberAction | null} statusAction - Action on their status.
 */

/**
 * Writes the month a member joined.
 *
 * @param {unknown} date - Date of the API, as an ISO text.
 * @returns {string} The month, such as `Oct 2026`, or an empty text for no readable date.
 */
export const formatJoined = (date) => {
  const day = readApiDate(date);

  return day ? JOINED_FORMAT.format(day) : '';
};

/**
 * Reads a count of the API.
 *
 * @param {unknown} value - Count.
 * @returns {number} The count, or 0 for anything but a whole number from 0.
 */
const readCount = value => (Number.isInteger(value) && value >= 0 ? value : 0);

/**
 * Builds an action of a row for the name of its member.
 *
 * @param {Object} params
 * @param {Object | undefined} params.action - Action, as the constants hold it.
 * @param {string} params.name - Name of the member.
 * @returns {MemberAction | null} The action, or nothing without one.
 */
const toAction = ({ action, name }) => (action ? { ...action, toast: action.toast(name) } : null);

/**
 * Builds the row of a member.
 *
 * @param {Object} member - Member, as the API gives them.
 * @returns {MemberRow} The row.
 */
export const toMemberRow = (member) => {
  const email = isNonBlankText(member.email) ? member.email.trim() : '';
  const name = isNonBlankText(member.name) ? member.name.trim() : email;
  const joined = formatJoined(member.createdAt);
  const isOwner = member.role === ROLES.owner;
  const status = Object.hasOwn(STATUS_PILLS, member.status) ? member.status : ACCOUNT_STATUSES.active;

  return {
    id: member.id,
    name,
    initials: toInitials(name),
    detail: [email, joined && `joined ${joined}`].filter(Boolean).join(', '),
    roleText: toRoleText(member.role),
    boardCount: readCount(member.boardCount),
    pluginCount: readCount(member.pluginCount),
    statusPill: STATUS_PILLS[status],
    isOwner,
    roleAction: isOwner ? null : toAction({ action: Object.hasOwn(ROLE_ACTIONS, member.role) ? ROLE_ACTIONS[member.role] : undefined, name }),
    statusAction: isOwner ? null : toAction({ action: STATUS_ACTIONS[status], name })
  };
};

/**
 * Builds the rows of the members table.
 *
 * @param {unknown} members - Members, as the API gives them.
 * @returns {MemberRow[]} The rows, in the order of the API, without the members without an id.
 */
export const toMemberRows = (members) => {
  if (!Array.isArray(members)) return [];

  return members.filter(member => isNonBlankText(member?.id)).map(toMemberRow);
};

/**
 * Writes the count of the members found.
 *
 * @param {Object} params
 * @param {number} params.shown - Members in the table.
 * @param {unknown} params.total - Members that match the search, as the API counts them.
 * @returns {string} The count, such as `5 members`, or `200 of 340 members` when the API gave
 *   part of them.
 */
export const toCountText = ({ shown, total }) => {
  const count = Math.max(readCount(total), shown);
  const words = count === 1 ? COUNT_WORDS.one : COUNT_WORDS.many;

  return shown < count ? `${shown} of ${count} ${words}` : `${count} ${words}`;
};
