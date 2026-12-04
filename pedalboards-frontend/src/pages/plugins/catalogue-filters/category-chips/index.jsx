// Dependencies
import { useId } from 'react';

// Components
import FilterHeading from '../filter-heading';

// Constants
import { ALL_CATEGORIES_LABEL, CATEGORY_HEADING } from '../constants';

// Utils
import { isFacetValue } from '../../../../utils/catalogue-query';
import { isSelectedValue, listFilterNames } from '../utils';

// Style
import './style.scss';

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
 */

/**
 * Chips that pick one category of plugins, "All" first, each a toggle button whose pressed state
 * shows the category picked. A category of the URL that the API does not list still shows, so
 * that the visitor sees it and can leave it.
 *
 * @param {CategoryChipsProps} props
 */
const CategoryChips = ({
  categories = [], selectedCategory = null, onChange, headingLevel
}) => {
  const headingId = useId();
  const selected = isFacetValue(selectedCategory) ? [selectedCategory] : [];
  const names = listFilterNames({ facets: categories, selected });
  const pick = (category) => {
    if (typeof onChange === 'function') onChange(category);
  };

  return (
    <div className="category-chips">
      <FilterHeading id={headingId} level={headingLevel}>{CATEGORY_HEADING}</FilterHeading>
      <div className="category-chips-list" role="group" aria-labelledby={headingId}>
        <button type="button" className="category-chip" aria-pressed={selected.length === 0} onClick={() => pick(null)}>
          {ALL_CATEGORIES_LABEL}
        </button>
        {names.map(name => (
          <button
            key={name}
            type="button"
            className="category-chip"
            aria-pressed={isSelectedValue({ selected, value: name })}
            onClick={() => pick(name)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryChips;
