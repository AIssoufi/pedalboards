// Dependencies
import { useId } from 'react';

// Components
import FilterHeading from '../filter-heading';

// Constants
import { BRAND_HEADING } from '../constants';

// Utils
import {
  isSelectedValue, listFilterNames, toggleSelectedValue
} from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link BrandCheckboxes}.
 *
 * @typedef {Object} BrandCheckboxesProps
 * @property {Array<import('../../../../redux/facets/utils').Facet>} [brands=[]] - Brands of the
 *   plugins, one checkbox each.
 * @property {Array<string>} [selectedBrands=[]] - Brands ticked.
 * @property {(brands: Array<string>) => void} [onChange] - Called with the brands ticked once a
 *   checkbox changes.
 * @property {number} [headingLevel=2] - Level of the heading of the group.
 */

/**
 * Checkboxes that pick any number of brands, in two columns. A plugin of any brand ticked shows.
 * A brand of the URL that the API does not list still shows, ticked, so that the visitor can
 * untick it. Nothing renders without a brand to show.
 *
 * @param {BrandCheckboxesProps} props
 */
const BrandCheckboxes = ({
  brands = [], selectedBrands = [], onChange, headingLevel
}) => {
  const headingId = useId();
  const names = listFilterNames({ facets: brands, selected: selectedBrands });
  if (names.length === 0) return null;

  const toggle = (brand) => {
    if (typeof onChange === 'function') onChange(toggleSelectedValue({ selected: selectedBrands, value: brand }));
  };

  return (
    <div className="brand-checkboxes">
      <FilterHeading id={headingId} level={headingLevel}>{BRAND_HEADING}</FilterHeading>
      <div className="brand-checkboxes-list" role="group" aria-labelledby={headingId}>
        {names.map(name => (
          <label key={name} className="brand-checkbox">
            <input
              type="checkbox"
              className="brand-checkbox-input"
              checked={isSelectedValue({ selected: selectedBrands, value: name })}
              onChange={() => toggle(name)}
            />
            {name}
          </label>
        ))}
      </div>
    </div>
  );
};

export default BrandCheckboxes;
