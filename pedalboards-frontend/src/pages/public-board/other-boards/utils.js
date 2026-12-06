// Constants
import { TITLE_START, UNNAMED_AUTHOR_TEXT } from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';

/**
 * Builds the title of the other boards of an author, who is named by their first name only.
 *
 * @param {unknown} authorName - Display name of the author.
 * @returns {string} Such as "Other boards by Léa", or "Other boards by this member" without a name.
 * @example
 * buildOtherBoardsTitle('Léa Martin'); // 'Other boards by Léa'
 * buildOtherBoardsTitle(''); // 'Other boards by this member'
 */
export const buildOtherBoardsTitle = (authorName) => {
  const firstName = isNonBlankText(authorName) ? authorName.trim().split(/\s+/)[0] : UNNAMED_AUTHOR_TEXT;
  return `${TITLE_START} ${firstName}`;
};
