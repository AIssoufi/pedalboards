/**
 * Picks the element that takes the focus once an item of a list is removed, such as a column of
 * the compare page or a pedal of the builder: the button now at its place, else the one of the
 * last item, else the fallback, such as the main heading, when no item is left.
 *
 * @param {Object} params
 * @param {ArrayLike<HTMLElement>} [params.buttons] - Buttons of the items left, in their order.
 * @param {number} params.index - Index of the item removed.
 * @param {HTMLElement | null} [params.fallback] - Element that takes the focus without a button.
 * @returns {HTMLElement | null} The element to focus.
 */
const pickFocusAfterRemoval = ({ buttons = [], index, fallback = null }) => {
  const lastIndex = buttons.length - 1;
  return buttons[Math.min(index, lastIndex)] ?? fallback;
};

export { pickFocusAfterRemoval };
