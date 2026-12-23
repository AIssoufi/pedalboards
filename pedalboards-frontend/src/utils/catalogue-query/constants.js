/** Query parameter of the catalogue holding the searched text. */
export const SEARCH_TEXT_PARAM = 'q';

/** Query parameter of the catalogue holding the field searched, left out for the name. */
export const SEARCH_FIELD_PARAM = 'in';

/**
 * Query parameter of the catalogue holding the system picked among the chips, a key of SYSTEM_NAMES,
 * and left out for all of them.
 */
export const SYSTEM_PARAM = 'system';

/** Query parameter of the catalogue holding the category picked among the chips. */
export const CATEGORY_PARAM = 'category';

/** Query parameter of the catalogue holding a ticked brand, repeated for each of them. */
export const BRAND_PARAM = 'brand';

/**
 * Query parameter of the catalogue that lists the favourites only, with FAVOURITES_ONLY_VALUE, and
 * left out otherwise.
 */
export const FAVOURITES_PARAM = 'favourites';

/** Value of FAVOURITES_PARAM that lists the favourites only. */
export const FAVOURITES_ONLY_VALUE = 'only';

/** Query parameter of the catalogue holding the sort, left out for the default one. */
export const ORDER_PARAM = 'sort';

/** Query parameter holding the number of the page shown. */
export const PAGE_PARAM = 'page';

/** Fields that the search reads, as the URL names them. */
export const SEARCH_FIELDS = Object.freeze({
  NAME: 'name',
  BRAND: 'brand',
  CATEGORY: 'category'
});

/** Field of a search without one, which the visitor reads as the name printed on a card. */
export const DEFAULT_SEARCH_FIELD = SEARCH_FIELDS.NAME;

/** Field of the API that each field of the search filters on, as `filterby[<field>]`. */
export const API_SEARCH_FIELDS = Object.freeze({
  [SEARCH_FIELDS.NAME]: 'name',
  [SEARCH_FIELDS.BRAND]: 'brand',
  [SEARCH_FIELDS.CATEGORY]: 'categories'
});

/** Field of the API holding the name printed on a card, which a name search filters on too. */
export const API_LABEL_FIELD = 'label';

/**
 * Parameters of the former URLs of the catalogue, such as `?label=Gx`, read as a search in the
 * field they map to, so that a shared address still shows its plugins. The former `brand` search
 * now reads as the brand of the checkboxes, which finds the same plugins for a whole brand.
 */
export const LEGACY_SEARCH_PARAMS = Object.freeze({
  name: SEARCH_FIELDS.NAME,
  label: SEARCH_FIELDS.NAME,
  categories: SEARCH_FIELDS.CATEGORY
});

/** Sorts of the catalogue, as the API names them in its `orderby` parameter. */
export const PLUGIN_ORDERS = Object.freeze({
  NAME: 'label',
  NAME_DESCENDING: 'label-desc',
  BRAND: 'brand',
  CATEGORY: 'category'
});

/** Sort of the catalogue without one, by name from A to Z, which the API applies by itself. */
export const DEFAULT_ORDER = PLUGIN_ORDERS.NAME;

/** Query parameter of the API holding the sort. */
export const API_ORDER_PARAM = 'orderby';

/** Query parameter of the API holding the id of a plugin to keep, repeated for each of them. */
export const API_ID_PARAM = 'id';

/** Most brands that a query keeps, the most values the API takes for one facet. */
export const MAX_BRAND_COUNT = 32;

/** Longest brand or category that a query keeps, the longest facet value the API takes. */
export const MAX_FACET_VALUE_LENGTH = 100;
