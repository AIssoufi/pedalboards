// Constants
import { DEFAULT_HEADING_LEVEL, HEADING_LEVELS } from './constants';

// Utils
import { isFacetValue, isSameFacetValue } from '../../../utils/catalogue-query';

/**
 * Tells whether a value is among the selected ones, whatever its case, as the API compares them.
 *
 * @param {Object} params
 * @param {unknown} params.selected - Values selected, such as the brands of the URL.
 * @param {string} params.value - Value to look for.
 * @returns {boolean} True when one of the selected values is the same.
 * @example
 * isSelectedValue({ selected: ['mda'], value: 'MDA' }); // true
 */
export const isSelectedValue = ({ selected, value }) => (
  Array.isArray(selected) && selected.some(selectedValue => isSameFacetValue({ first: selectedValue, second: value }))
);

/**
 * Lists the names that a group of filters shows: those of the facets, then the selected values
 * that no facet holds, such as a brand of a shared URL, so that the visitor can still clear them.
 *
 * @param {Object} params
 * @param {unknown} params.facets - Facets of the API, such as `[{ name: 'MDA', count: 12 }]`.
 * @param {unknown} params.selected - Values selected.
 * @returns {Array<string>} The names, each once whatever its case.
 * @example
 * listFilterNames({ facets: [{ name: 'MDA' }], selected: ['mda', 'Acme'] }); // ['MDA', 'Acme']
 */
export const listFilterNames = ({ facets, selected }) => {
  const facetNames = Array.isArray(facets) ? facets.map(facet => facet?.name) : [];
  const selectedValues = Array.isArray(selected) ? selected : [];

  return [...facetNames, ...selectedValues]
    .filter(isFacetValue)
    .reduce((names, name) => (isSelectedValue({ selected: names, value: name }) ? names : [...names, name]), []);
};

/**
 * Ticks or unticks a value among the selected ones.
 *
 * @param {Object} params
 * @param {unknown} params.selected - Values selected.
 * @param {string} params.value - Value to tick or untick.
 * @returns {Array<string>} The selected values without the value when it was ticked, whatever its
 *   case, or with it at the end.
 * @example
 * toggleSelectedValue({ selected: ['MDA'], value: 'TAP' }); // ['MDA', 'TAP']
 * toggleSelectedValue({ selected: ['MDA', 'TAP'], value: 'mda' }); // ['TAP']
 */
export const toggleSelectedValue = ({ selected, value }) => {
  const selectedValues = Array.isArray(selected) ? selected : [];
  const isSelected = isSelectedValue({ selected: selectedValues, value });

  return isSelected
    ? selectedValues.filter(selectedValue => !isSameFacetValue({ first: selectedValue, second: value }))
    : [...selectedValues, value];
};

/**
 * Gives the tag of the headings of the groups.
 *
 * @param {unknown} level - Level asked for, such as 3 inside a sheet titled by a heading of level 2.
 * @returns {string} The tag, such as `h3`, of the default level when the level is not one of
 *   HEADING_LEVELS.
 */
export const toHeadingTag = level => `h${HEADING_LEVELS.includes(level) ? level : DEFAULT_HEADING_LEVEL}`;
