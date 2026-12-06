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
export const pickActiveSectionId = ({ hash, sections }) => {
  if (!Array.isArray(sections)) return undefined;
  const id = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  const isKnownSection = sections.some(section => section?.id === id);
  return isKnownSection ? id : sections[0]?.id;
};
