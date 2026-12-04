// Key of an item that is its own key, such as an id
const toItself = item => item;

/**
 * Adds an item to a list that keeps a number of items at most, or removes it when the list holds
 * it already: the list of a checkbox or a toggle button. Adding past the limit drops the oldest
 * items, at the start of the list.
 *
 * @template T
 * @param {Object} params
 * @param {Array<T>} params.items - Items of the list, the oldest first.
 * @param {T} params.item - Item to add or to remove.
 * @param {number} params.maxCount - Most items of the list.
 * @param {(item: T) => unknown} [params.getKey] - Gives the key that tells two items apart, such
 *   as their id. @default the item itself
 * @returns {Array<T>} A new list.
 * @example
 * toggleCappedItem({ items: ['a', 'b'], item: 'c', maxCount: 2 }); // ['b', 'c']
 * toggleCappedItem({ items: ['a', 'b'], item: 'a', maxCount: 2 }); // ['b']
 */
const toggleCappedItem = ({
  items, item, maxCount, getKey = toItself
}) => {
  const list = Array.isArray(items) ? items : [];
  const key = getKey(item);
  const isInList = list.some(listItem => getKey(listItem) === key);

  if (isInList) return list.filter(listItem => getKey(listItem) !== key);

  // A list that takes no item stays as it is
  const takesItems = Number.isInteger(maxCount) && maxCount > 0;
  if (!takesItems) return list;

  const grownList = [...list, item];
  return grownList.slice(Math.max(grownList.length - maxCount, 0));
};

export { toggleCappedItem };
