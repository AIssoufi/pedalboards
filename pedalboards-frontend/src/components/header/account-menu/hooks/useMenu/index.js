// Dependencies
import {
  useCallback, useEffect, useRef, useState
} from 'react';
import { useLocation } from 'react-router';

// Constants
import { FOCUS_TARGETS, KEYS, MENU_ITEM_SELECTOR } from '../../constants';

// Utils
import { getNextIndex } from '../../utils';

/**
 * Lists the items of a menu, in their order.
 *
 * @param {HTMLElement | null} menu - Element of the menu.
 * @returns {HTMLElement[]} Its items, none without a menu.
 */
const listItems = menu => [...(menu?.querySelectorAll(MENU_ITEM_SELECTOR) ?? [])];

/**
 * Gives the focus to the first or the last item of a menu.
 *
 * @param {Object} params
 * @param {HTMLElement | null} params.menu - Element of the menu.
 * @param {string} params.target - One of FOCUS_TARGETS.
 */
const focusItem = ({ menu, target }) => {
  const items = listItems(menu);
  const item = target === FOCUS_TARGETS.LAST ? items.at(-1) : items[0];
  item?.focus();
};

/**
 * State and keyboard of a menu button and its menu, as the menu button pattern of the ARIA
 * practices asks: the button, Enter, Space or Down open the menu on its first item and Up on its
 * last; in the menu, the arrows go round the items, Home and End reach the ends, Escape closes it
 * and gives the focus back to the button, Tab closes it and moves on. A click outside, or a new
 * page, closes it too. Must be used inside a router.
 *
 * @returns {{
 *   isOpen: boolean,
 *   buttonRef: import('react').RefObject<HTMLButtonElement>,
 *   menuRef: import('react').RefObject<HTMLElement>,
 *   onButtonClick: () => void,
 *   onButtonKeyDown: (event: import('react').KeyboardEvent) => void,
 *   onMenuKeyDown: (event: import('react').KeyboardEvent) => void,
 *   close: (options?: { restoreFocus?: boolean }) => void
 * }} Whether the menu is open, the refs and handlers of the button and of the menu, and a way
 *   to close it, giving the focus back to the button or not.
 */
const useMenu = () => {
  const { key: locationKey } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [shownLocationKey, setShownLocationKey] = useState(locationKey);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  // Item to focus once the menu shows, set when it opens
  const focusTargetRef = useRef(null);

  // Each entry of the history has its own key: a new page closes the menu during the render
  if (locationKey !== shownLocationKey) {
    setShownLocationKey(locationKey);
    setIsOpen(false);
  }

  const open = useCallback((target) => {
    if (isOpen) {
      focusItem({ menu: menuRef.current, target });
      return;
    }
    focusTargetRef.current = target;
    setIsOpen(true);
  }, [isOpen]);

  const close = useCallback(({ restoreFocus = false } = {}) => {
    setIsOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  // Once the menu shows, its first or last item takes the focus
  useEffect(() => {
    if (!isOpen || !focusTargetRef.current) return;
    focusItem({ menu: menuRef.current, target: focusTargetRef.current });
    focusTargetRef.current = null;
  }, [isOpen]);

  // A press outside the button and the menu closes it, leaving the focus where the press puts it
  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsidePress = (event) => {
      const isInside = [buttonRef.current, menuRef.current].some(element => element?.contains(event.target));
      if (!isInside) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [isOpen]);

  const onButtonClick = useCallback(() => {
    if (isOpen) {
      close();
      return;
    }
    open(FOCUS_TARGETS.FIRST);
  }, [close, isOpen, open]);

  const onButtonKeyDown = useCallback((event) => {
    const target = {
      [KEYS.ARROW_DOWN]: FOCUS_TARGETS.FIRST,
      [KEYS.ARROW_UP]: FOCUS_TARGETS.LAST
    }[event.key];
    if (!target) return;
    event.preventDefault();
    open(target);
  }, [open]);

  const onMenuKeyDown = useCallback((event) => {
    if (event.key === KEYS.ESCAPE) {
      event.preventDefault();
      // The panel of the header, open on small screens, keeps showing
      event.stopPropagation();
      close({ restoreFocus: true });
      return;
    }
    if (event.key === KEYS.TAB) {
      close();
      return;
    }
    const items = listItems(menuRef.current);
    const index = items.indexOf(document.activeElement);
    const nextIndex = getNextIndex({ index, count: items.length, key: event.key });
    if (nextIndex === null) return;
    event.preventDefault();
    items[nextIndex].focus();
  }, [close]);

  return {
    isOpen, buttonRef, menuRef, onButtonClick, onButtonKeyDown, onMenuKeyDown, close
  };
};

export default useMenu;
