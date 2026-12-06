// Dependencies
import { useEffect, useRef } from 'react';

/**
 * Gives the focus to an element once a change of the page brought it, or each time a change runs
 * while it shows: the control that had the focus is gone, as "Hide this board" makes way for "Show
 * it again" and back. Nothing takes the focus before the first change, on the first render of the
 * page.
 *
 * @param {unknown} changeCount - Count of the changes made on the page, 0 before the first one.
 * @returns {import('react').RefObject<HTMLElement | null>} The ref to put on the element.
 */
const useFocusAfterChange = (changeCount) => {
  const elementRef = useRef(null);
  const hasChanged = Number.isInteger(changeCount) && changeCount > 0;

  useEffect(() => {
    if (hasChanged) elementRef.current?.focus();
  }, [changeCount, hasChanged]);

  return elementRef;
};

export default useFocusAfterChange;
