// Utils
import { isNonBlankText } from '../../utils/text';

/**
 * Keeps the sections that a legal page can show and link to: those with an anchor and a title.
 *
 * @param {*} sections - Sections of the page, such as `[{ id: 'who', title: 'Who we are' }]`.
 * @returns {Array<{ id: string, title: string, content?: import('react').ReactNode }>} The sections
 *   with a non-blank `id` and `title`, in their order; an empty list for a value that is not one.
 * @example
 * keepShownSections([{ id: 'who', title: 'Who we are' }, { title: 'No anchor' }]);
 * // [{ id: 'who', title: 'Who we are' }]
 */
export const keepShownSections = sections => (Array.isArray(sections) ? sections : []).filter(
  section => isNonBlankText(section?.id) && isNonBlankText(section?.title)
);

/**
 * Gives the id of the heading of a section, which names the section for assistive technologies.
 *
 * @param {string} id - Anchor of the section, such as `who`.
 * @returns {string} The id of its heading, such as `who-title`.
 */
export const toHeadingId = id => `${id}-title`;
