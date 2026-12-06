/**
 * Tells whether a click landed on a link or inside one, such as on the badge of a link.
 *
 * @param {EventTarget | null} [target] - Target of the click.
 * @returns {boolean} True inside a link with an address.
 */
const isInsideLink = target => target instanceof Element && target.closest('a[href]') !== null;

export {
  isInsideLink
};
