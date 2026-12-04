// Utils
import { isFacetValue } from '../../utils/catalogue-query';

/**
 * A brand or a category of the plugins.
 *
 * @typedef {Object} Facet
 * @property {string} name - Name of the brand or the category.
 * @property {number} count - Number of plugins of it.
 */

/**
 * Keeps the facets of a list of the API that the filters can show: a name the API takes, each
 * once whatever its case, and a count of plugins.
 *
 * @param {unknown} facets - List of the API, such as `[{ name: 'MDA', count: 12 }]`.
 * @returns {Array<Facet>} The facets, in their order. A count that is not a whole number from 0
 *   reads as 0.
 * @example
 * toFacetList([{ name: 'MDA', count: 12 }, { name: '' }, 'TAP']); // [{ name: 'MDA', count: 12 }]
 */
const toFacetList = (facets) => {
  if (!Array.isArray(facets)) return [];

  return facets.reduce((kept, facet) => {
    const name = facet?.name;
    const isKept = isFacetValue(name)
      && !kept.some(keptFacet => keptFacet.name.toLowerCase() === name.toLowerCase());
    if (!isKept) return kept;

    const count = Number.isInteger(facet.count) && facet.count >= 0 ? facet.count : 0;
    return [...kept, { name, count }];
  }, []);
};

/**
 * Reads the brands and the categories of an answer of `/api/facets`, which may miss fields or
 * hold values of another type.
 *
 * @param {unknown} answer - Body of the answer, such as `{ data: { brands: [...], categories: [...] } }`.
 * @returns {{ brands: Array<Facet>, categories: Array<Facet> }} The brands and the categories.
 */
const toFacets = (answer) => {
  const data = answer?.data;
  return {
    brands: toFacetList(data?.brands),
    categories: toFacetList(data?.categories)
  };
};

export { toFacetList, toFacets };
