// Constants
import { PLUGINS_TEXTS, SECTION_LIST, SECTIONS } from './constants';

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
 * Gives the sentence of the Plugins section for a role.
 *
 * @param {unknown} role - Role of the member.
 * @returns {string} The sentence, or an empty text for a role without the section.
 */
export const toPluginsText = role => (Object.hasOwn(PLUGINS_TEXTS, role) ? PLUGINS_TEXTS[role] : '');

export const pickActiveSectionId = ({ hash, sections }) => {
  if (!Array.isArray(sections)) return undefined;
  const id = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  const isKnownSection = sections.some(section => section?.id === id);
  return isKnownSection ? id : sections[0]?.id;
};
