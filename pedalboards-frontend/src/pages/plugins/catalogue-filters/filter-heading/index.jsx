// Dependencies
import { createElement } from 'react';

// Utils
import { toHeadingTag } from '../utils';

/**
 * Props of {@link FilterHeading}.
 *
 * @typedef {Object} FilterHeadingProps
 * @property {string} [id] - Id of the heading, which names the group of the filter.
 * @property {number} [level=2] - Level of the heading, 2 to 4: 3 inside a sheet titled by a
 *   heading of level 2. Another level reads as 2.
 * @property {import('react').ReactNode} [children] - Text of the heading.
 */

/**
 * Heading of a group of filters, such as "Category", at the level that its place in the page asks
 * for.
 *
 * @param {FilterHeadingProps} props
 */
const FilterHeading = ({ id, level, children }) => createElement(
  toHeadingTag(level),
  { id, className: 'catalogue-filters-heading' },
  children
);

export default FilterHeading;
