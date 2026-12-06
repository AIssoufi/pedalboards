// Constants
import { PLUGIN_COUNT_WORDS } from './constants';

// Utils
import { toRoleText } from '../../../utils/roles';

/**
 * Writes the role of the author of a proposal and how many plugins of theirs are live.
 *
 * @param {unknown} author - Author, as the API gives them, with their `role` and `pluginCount`.
 * @returns {string} The line, such as `Plugin author, 2 live plugins`.
 */
export const toAuthorLine = (author) => {
  const count = Number.isInteger(author?.pluginCount) && author.pluginCount > 0 ? author.pluginCount : 0;
  const words = [PLUGIN_COUNT_WORDS.none, PLUGIN_COUNT_WORDS.one][count] ?? PLUGIN_COUNT_WORDS.many(count);
  const role = toRoleText(author?.role);

  return role ? `${role}, ${words}` : `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};
