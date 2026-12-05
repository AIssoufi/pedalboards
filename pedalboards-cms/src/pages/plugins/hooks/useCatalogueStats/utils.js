// Utils
import { readCount } from '../../utils';

/**
 * @typedef {object} CatalogueStats
 * @property {number} pluginCount - Number of plugins of the catalogue.
 * @property {number} brandCount - Number of brands of the catalogue.
 * @property {number} categoryCount - Number of categories of the catalogue.
 */

/**
 * Counts the entries of a list of facets.
 *
 * @param {unknown} facets - Brands or categories given by the API.
 * @returns {number} Their number, or 0 for anything other than a list.
 */
const countFacets = facets => (Array.isArray(facets) ? facets.length : 0);

/**
 * Reads the counts of the catalogue from the answers of the count and the facets routes.
 *
 * @param {Object} [params]
 * @param {unknown} [params.countAnswer] - Answer of `GET /api/plugins/count`.
 * @param {unknown} [params.facetsAnswer] - Answer of `GET /api/facets`.
 * @returns {CatalogueStats} The counts, each 0 when its answer does not hold it.
 * @example
 * readCatalogueStats({
 *   countAnswer: { data: 50 },
 *   facetsAnswer: { data: { brands: [{ name: 'MDA', count: 9 }], categories: [] } }
 * }); // { pluginCount: 50, brandCount: 1, categoryCount: 0 }
 */
export const readCatalogueStats = ({ countAnswer, facetsAnswer } = {}) => ({
  pluginCount: readCount(countAnswer?.data),
  brandCount: countFacets(facetsAnswer?.data?.brands),
  categoryCount: countFacets(facetsAnswer?.data?.categories)
});
