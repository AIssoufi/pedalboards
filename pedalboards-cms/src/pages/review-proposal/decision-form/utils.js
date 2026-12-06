// Constants
import { DECISION_TEXTS, DECISIONS, DECISIONS_WITH_NOTE } from './constants';

/**
 * Texts of the form for one decision.
 *
 * @typedef {Object} DecisionTexts
 * @property {string} submit - Text of the submit button.
 * @property {boolean} needsNote - Whether the decision needs a note.
 * @property {string} noteLabel - Label of the note, empty without one.
 * @property {string} placeholder - Placeholder of the note, empty without one.
 * @property {string} noteError - Problem of a missing note, empty without one.
 */

/**
 * Reads a decision of the form.
 *
 * @param {unknown} value - Value of the chosen radio button.
 * @returns {string} The decision, or `approve` for anything else.
 */
export const readDecision = value => (Object.values(DECISIONS).includes(value) ? value : DECISIONS.approve);

/**
 * Gives the texts of the form for a decision, which call the author by their first name.
 *
 * @param {Object} params
 * @param {unknown} params.decision - The decision.
 * @param {string} params.firstName - First name of the author.
 * @returns {DecisionTexts} The texts.
 * @example
 * toDecisionTexts({ decision: 'ask_changes', firstName: 'Léa' }).noteLabel;
 * // 'What should Léa change?'
 */
export const toDecisionTexts = ({ decision, firstName }) => {
  const known = readDecision(decision);
  const texts = DECISION_TEXTS[known];
  const needsNote = DECISIONS_WITH_NOTE.includes(known);

  return {
    submit: texts.submit(),
    needsNote,
    noteLabel: needsNote ? texts.noteLabel(firstName) : '',
    placeholder: needsNote ? texts.placeholder(firstName) : '',
    noteError: needsNote ? texts.noteError(firstName) : ''
  };
};
