// Components
import BrandCheckboxes from './brand-checkboxes';
import CategoryChips from './category-chips';
import FavouritesSwitch from './favourites-switch';
import SystemChips from './system-chips';

// Constants
import { DEFAULT_HEADING_LEVEL, FACETS_ERROR_TEXT } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link CatalogueFilters}.
 *
 * @typedef {Object} CatalogueFiltersProps
 * @property {Array<import('../../../redux/facets/utils').Facet>} [categories=[]] - Categories of
 *   the plugins.
 * @property {Array<import('../../../redux/facets/utils').Facet>} [brands=[]] - Brands of the
 *   plugins.
 * @property {boolean} [hasFailed=false] - Whether the brands and categories failed to load, which
 *   a message then tells.
 * @property {string | null} [selectedSystem=null] - System picked, a key of SYSTEM_NAMES.
 * @property {string | null} [selectedCategory=null] - Category picked.
 * @property {Array<string>} [selectedBrands=[]] - Brands ticked.
 * @property {(system: string | null) => void} [onSystemChange] - Called with the system picked, or
 *   null for all of them.
 * @property {(category: string | null) => void} [onCategoryChange] - Called with the category
 *   picked, or null for all of them.
 * @property {(brands: Array<string>) => void} [onBrandsChange] - Called with the brands ticked.
 * @property {boolean} [isFavouritesOnly=false] - Whether the catalogue lists the favourites only.
 * @property {(isOn: boolean) => void} [onFavouritesOnlyChange] - Called with the new state of the
 *   "Favourites only" switch.
 * @property {number} [headingLevel=2] - Level of the headings of the groups.
 */

/**
 * Filters of the catalogue: the chips of the systems, the chips of the categories, the checkboxes of
 * the brands, then the "Favourites only" switch. The systems are always there. While the brands and
 * categories load, only "All" shows under "Category"; when they fail to load, a message says so
 * under it.
 *
 * @param {CatalogueFiltersProps} props
 */
const CatalogueFilters = ({
  categories = [],
  brands = [],
  hasFailed = false,
  selectedSystem = null,
  selectedCategory = null,
  selectedBrands = [],
  onSystemChange,
  onCategoryChange,
  onBrandsChange,
  isFavouritesOnly = false,
  onFavouritesOnlyChange,
  headingLevel = DEFAULT_HEADING_LEVEL
}) => (
  <div className="catalogue-filters">
    <SystemChips selectedSystem={selectedSystem} onChange={onSystemChange} headingLevel={headingLevel} />
    <CategoryChips
      categories={categories}
      selectedCategory={selectedCategory}
      onChange={onCategoryChange}
      headingLevel={headingLevel}
    />
    {hasFailed && <p className="catalogue-filters-error">{FACETS_ERROR_TEXT}</p>}
    <BrandCheckboxes
      brands={brands}
      selectedBrands={selectedBrands}
      onChange={onBrandsChange}
      headingLevel={headingLevel}
    />
    <FavouritesSwitch isOn={isFavouritesOnly} onChange={onFavouritesOnlyChange} />
  </div>
);

export default CatalogueFilters;
