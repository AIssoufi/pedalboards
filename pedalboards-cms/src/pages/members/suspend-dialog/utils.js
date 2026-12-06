// Constants
import { SUSPEND_TEXTS } from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

/**
 * Writes the question of the window for a member.
 *
 * @param {unknown} name - Name of the member, as their row shows it.
 * @returns {string} The question, such as "Suspend Léa Martin?".
 * @example
 * toSuspendTitle('Léa Martin'); // 'Suspend Léa Martin?'
 * toSuspendTitle(''); // 'Suspend this member?'
 */
export const toSuspendTitle = (name) => {
  const shownName = isNonBlankText(name) ? name.trim() : SUSPEND_TEXTS.FALLBACK_NAME;
  return `${SUSPEND_TEXTS.TITLE_START} ${shownName}?`;
};
