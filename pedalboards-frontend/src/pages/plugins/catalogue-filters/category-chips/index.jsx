// Components
import FilterChips from '../filter-chips';

// Constants
import { CATEGORY_HEADING } from '../constants';

// Utils
import { isFacetValue } from '../../../../utils/catalogue-query';
import { isSelectedValue, listFilterNames } from '../utils';

/**
 * Props of {@link CategoryChips}.
 *
 * @typedef {Object} CategoryChipsProps
 * @property {Array<import('../../../../redux/facets/utils').Facet>} [categories=[]] - Categories
 *   of the plugins, one chip each after "All".
 * @property {string | null} [selectedCategory=null] - Category picked, whose chip is pressed.
 *   "All" is pressed without one.
 * @property {(category: string | null) => void} [onChange] - Called with the category of a chip,
 *   or null for "All".
 * @property {number} [headingLevel=2] - Level of the heading of the group.
 * @property {import('react').Ref<HTMLDivElement>} [ref] - Group of the chips, which takes the focus.
 */

/**
 * Chips that pick one category of plugins, "All" first. A category of the URL that the API does not
 * list still shows, so that the visitor sees it and can leave it.
 *
 * @param {CategoryChipsProps} props
 */
const CategoryChips = ({
  categories = [], selectedCategory = null, onChange, headingLevel, ref
}) => {
  const selected = isFacetValue(selectedCategory) ? [selectedCategory] : [];
  const names = listFilterNames({ facets: categories, selected });

  return (
    <FilterChips
      ref={ref}
      heading={CATEGORY_HEADING}
      headingLevel={headingLevel}
      chips={names.map(name => ({ value: name, label: name, isPicked: isSelectedValue({ selected, value: name }) }))}
      onPick={onChange}
    />
  );
};

export default CategoryChips;
