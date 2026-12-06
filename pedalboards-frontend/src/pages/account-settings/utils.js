// Constants
import { MEMBER_ROLES } from '../../redux/account/constants';
import {
  AUTHOR_COUNT_TEXT_START, AUTHOR_REVIEW_TEXT, PLUGIN_WORD, PLUGINS_TEXTS, SECTION_LIST, SECTIONS
} from './constants';

// Utils
import { countWords } from '../../utils/board-meta';

/**
 * Picks the section that the side list marks as current: the one that the hash of the address
 * names, else the first.
 *
 * @param {Object} params
 * @param {unknown} params.hash - Hash of the address, such as `#your-data`.
 * @param {ReadonlyArray<{ id: string }>} params.sections - Sections of the page, in their order.
 * @returns {string | undefined} Id of the section, undefined without sections.
 * @example
 * pickActiveSectionId({ hash: '#your-data', sections: [{ id: 'profile' }, { id: 'your-data' }] });
 * // 'your-data'
 */
/**
 * Gives the sections of the page for a role: the Plugins section only for a member or an author,
 * who propose plugins.
 *
 * @param {unknown} role - Role of the member, one of MEMBER_ROLES.
 * @returns {ReadonlyArray<{ id: string, title: string, description?: string }>} The sections, in
 *   their order.
 */
export const toSectionList = role => SECTION_LIST.filter(section => (
  section.id !== SECTIONS.PLUGINS.id || Object.hasOwn(PLUGINS_TEXTS, role)
));

/**
 * Gives the sentence of the Plugins section for a role: an author reads how many of their plugins
 * are in the library, when the API gives that count.
 *
 * @param {Object} [params]
 * @param {unknown} [params.role] - Role of the member.
 * @param {unknown} [params.pluginCount] - Count of the plugins credited to them, as `GET /api/me`
 *   gives it; missing from an older API.
 * @returns {string} The sentence, or an empty text for a role without the section.
 * @example
 * toPluginsText({ role: 'author', pluginCount: 2 });
 * // 'You are the author of 2 plugins. Changes you propose go through a quick review before they go live.'
 */
export const toPluginsText = ({ role, pluginCount } = {}) => {
  if (!Object.hasOwn(PLUGINS_TEXTS, role)) return '';
  const hasCount = role === MEMBER_ROLES.AUTHOR && Number.isInteger(pluginCount) && pluginCount > 0;
  if (!hasCount) return PLUGINS_TEXTS[role];
  return `${AUTHOR_COUNT_TEXT_START} ${countWords({ count: pluginCount, word: PLUGIN_WORD })}. ${AUTHOR_REVIEW_TEXT}`;
};

export const pickActiveSectionId = ({ hash, sections }) => {
  if (!Array.isArray(sections)) return undefined;
  const id = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  const isKnownSection = sections.some(section => section?.id === id);
  return isKnownSection ? id : sections[0]?.id;
};
