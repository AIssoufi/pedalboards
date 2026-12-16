// Dependencies
import {
  useCallback, useEffect, useRef, useState
} from 'react';

// Constants
import { ESCAPE_KEY, OPEN_KEYS, TAB_KEY } from '../../constants';

// Utils
import { getMovedIndex, getSelectedIndex } from '../../utils';

/**
 * State and handlers of a select menu: a trigger button that opens a listbox of options.
 * - The trigger opens the menu on a click, which Enter and Space make, and on the up and down
 *   arrows; the focus then goes to the selected option.
 * - In the menu, the arrows, Home and End move the focus between the options, and a click, Enter
 *   or Space picks the focused one.
 * - A pick, or Escape, closes the menu and gives the focus back to the trigger.
 * - Tab closes it and moves the focus on from the trigger, and a click outside the menu closes it.
 *
 * @param {Object} params
 * @param {import('../../utils').SelectMenuOption[]} params.options - Usable options, from toOptionList.
 * @param {unknown} params.value - Selected value.
 * @param {(value: string) => void} [params.onChange] - Called with the value of a picked option
 *   other than the selected one.
 * @returns {{
 *   isOpen: boolean,
 *   activeIndex: number,
 *   selectedIndex: number,
 *   rootRef: import('react').RefObject<HTMLElement>,
 *   triggerRef: import('react').RefObject<HTMLButtonElement>,
 *   setOptionRef: (params: { index: number, element: HTMLElement | null }) => void,
 *   toggle: () => void,
 *   pick: (index: number) => void,
 *   handleTriggerKeyDown: (event: import('react').KeyboardEvent) => void,
 *   handleListKeyDown: (event: import('react').KeyboardEvent) => void
 * }} The state, the refs to attach and the handlers.
 */
const useSelectMenu = ({ options, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionElementsRef = useRef([]);
  const selectedIndex = getSelectedIndex({ options, value });

  const open = useCallback(() => {
    setActiveIndex(selectedIndex);
    setIsOpen(true);
  }, [selectedIndex]);

  const closeToTrigger = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  const toggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    open();
  };

  const pick = (index) => {
    const option = options[index];
    closeToTrigger();
    const isNewValue = option !== undefined && option.value !== value;
    if (isNewValue && typeof onChange === 'function') onChange(option.value);
  };

  const handleTriggerKeyDown = (event) => {
    if (!OPEN_KEYS.includes(event.key)) return;
    event.preventDefault();
    open();
  };

  const handleListKeyDown = (event) => {
    if (event.key === ESCAPE_KEY) {
      // The Escape of the menu closes nothing else, such as the menu of the header
      event.preventDefault();
      event.stopPropagation();
      closeToTrigger();
      return;
    }
    if (event.key === TAB_KEY) {
      // The focus goes back to the trigger now, and the Tab moves it on from there
      triggerRef.current?.focus();
      setIsOpen(false);
      return;
    }
    const movedIndex = getMovedIndex({ key: event.key, activeIndex, optionCount: options.length });
    if (movedIndex === null) return;
    event.preventDefault();
    setActiveIndex(movedIndex);
  };

  const setOptionRef = useCallback(({ index, element }) => {
    optionElementsRef.current[index] = element;
  }, []);

  // The active option of an open menu takes the focus
  useEffect(() => {
    if (isOpen) optionElementsRef.current[activeIndex]?.focus();
  }, [isOpen, activeIndex]);

  // A press outside the menu closes it, and leaves the focus where the press puts it
  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsidePress = (event) => {
      const isInside = rootRef.current?.contains(event.target) ?? false;
      if (!isInside) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [isOpen]);

  return {
    isOpen,
    activeIndex,
    selectedIndex,
    rootRef,
    triggerRef,
    setOptionRef,
    toggle,
    pick,
    handleTriggerKeyDown,
    handleListKeyDown
  };
};

export default useSelectMenu;
