// Constants
import { DELETE_DIALOG, WITHDRAW_DIALOG } from './constants';

/**
 * A proposal that a card withdraws, or deletes once rejected.
 *
 * @typedef {Object} Withdrawal
 * @property {string} id - Id of the proposal.
 * @property {string} name - Shown name of its plugin.
 * @property {boolean} isRejected - Whether the owner rejected it.
 */

/**
 * Tells whether a value is a withdrawal that the dialog can ask about.
 *
 * @param {unknown} value - Value.
 * @returns {boolean} Whether it is an object with the id of a proposal.
 */
export const isWithdrawal = value => typeof value === 'object'
  && value !== null
  && typeof value.id === 'string'
  && value.id.trim() !== '';

/**
 * Gives the texts of the dialog for a proposal.
 *
 * @param {Withdrawal} withdrawal - Proposal.
 * @returns {{ title: string, description: string, confirm: string, keep: string }} The question,
 *   what answering yes does, and the texts of the buttons.
 */
export const toWithdrawTexts = (withdrawal) => {
  const name = typeof withdrawal?.name === 'string' ? withdrawal.name : '';

  if (withdrawal?.isRejected === true) {
    return { ...DELETE_DIALOG, title: `Delete the proposal of ${name}?` };
  }
  return { ...WITHDRAW_DIALOG, title: `Withdraw the proposal of ${name}?` };
};

/**
 * Gives the message of the toast once a proposal is withdrawn or deleted.
 *
 * @param {Withdrawal} withdrawal - Proposal.
 * @returns {string} The message.
 */
export const toWithdrawnMessage = (withdrawal) => {
  const name = typeof withdrawal?.name === 'string' ? withdrawal.name : '';

  return withdrawal?.isRejected === true
    ? `Proposal of ${name} deleted`
    : `Proposal of ${name} withdrawn`;
};
