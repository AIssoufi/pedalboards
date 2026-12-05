// Dependencies
import { useEffect, useRef } from 'react';

// Constants
import { MOVE_OFFSETS } from '../../constants';

/**
 * Keeps the focus on a move button of a slot once its pedal moved: reordering the chain may take
 * the slot out of the page and put it back, which drops the focus. The slot asks for it before the
 * move, and gets it back once it renders at its new place.
 *
 * @returns {{
 *   earlierRef: import('react').RefObject<HTMLButtonElement | null>,
 *   laterRef: import('react').RefObject<HTMLButtonElement | null>,
 *   keepFocus: (offset: number) => void
 * }} The refs to give the buttons, and the function to call before a move by an offset.
 */
const useFocusAfterMove = () => {
  const earlierRef = useRef(null);
  const laterRef = useRef(null);
  const pendingOffsetRef = useRef(null);

  // After each render: the one of the new place follows the move
  useEffect(() => {
    const offset = pendingOffsetRef.current;
    if (offset === null) return;

    pendingOffsetRef.current = null;
    const button = offset === MOVE_OFFSETS.EARLIER ? earlierRef.current : laterRef.current;
    const hasLostFocus = button !== null && document.activeElement !== button;
    if (hasLostFocus) button.focus();
  });

  const keepFocus = (offset) => {
    pendingOffsetRef.current = offset;
  };

  return { earlierRef, laterRef, keepFocus };
};

export default useFocusAfterMove;
