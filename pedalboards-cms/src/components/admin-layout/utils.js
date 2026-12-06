// Helpers
import { RequestHelper } from '../../helpers';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { isOwner, usesAuthorSpace } from '../../utils/roles';

// Constants
import {
  SESSION_STATUS, SIGNED_OUT_STATUS, SUSPENDED_STATUS
} from './constants';

/**
 * @typedef {Object} AdminSession
 * @property {string} status - One of SESSION_STATUS.
 * @property {import('./sidebar/member-card').SignedInMember | null} member - The signed-in member,
 *   null in any other state.
 * @property {string} detail - The request that failed and how, when the API gave no answer.
 */

/**
 * Reads a text field of the member, trimmed.
 *
 * @param {unknown} value - Value of the field.
 * @returns {string} The text, or an empty text for any other value.
 */
const readText = value => (isNonBlankText(value) ? value.trim() : '');

/**
 * Builds the session from the answer of the API about the signed-in member. An answer without the
 * id or the role of a member counts as one that the admin cannot read.
 *
 * @param {unknown} answer - Answer of `GET /api/me`, with the member in `data`.
 * @returns {AdminSession} The session of the member, or an unreachable one.
 * @example
 * toSignedInSession({ data: { id: 'm1', email: 'lea@example.com', name: '', role: 'owner' } });
 * // { status: 'signed-in', member: { id: 'm1', email: 'lea@example.com', name: '', role: 'owner' }, detail: '' }
 */
export const toSignedInSession = (answer) => {
  const data = answer?.data ?? {};
  const member = {
    id: readText(data.id), email: readText(data.email), name: readText(data.name), role: readText(data.role)
  };
  const isMember = member.id !== '' && member.role !== '';
  if (!isMember) return { status: SESSION_STATUS.UNREACHABLE, member: null, detail: '' };
  return { status: SESSION_STATUS.SIGNED_IN, member, detail: '' };
};

/**
 * Builds the session from a request about the signed-in member that failed: no one is signed in,
 * the account is suspended, or the API gave no answer it can read.
 *
 * @param {unknown} error - Error of the request, with the status of the answer when there was one.
 * @returns {AdminSession} The session.
 */
export const toFailedSession = (error) => {
  if (error?.status === SIGNED_OUT_STATUS) return { status: SESSION_STATUS.SIGNED_OUT, member: null, detail: '' };
  if (error?.status === SUSPENDED_STATUS) return { status: SESSION_STATUS.SUSPENDED, member: null, detail: '' };
  return { status: SESSION_STATUS.UNREACHABLE, member: null, detail: RequestHelper.readRequestFailure(error).detail };
};

/**
 * Tells whether a member may open the admin: the owner, to manage the catalogue, and a member or an
 * author, to propose plugins in the author space. Any other role is refused.
 *
 * @param {unknown} member - The signed-in member.
 * @returns {boolean} Whether they may.
 */
export const canOpenAdmin = member => isOwner(member) || usesAuthorSpace(member);
