// Dependencies
import { useEffect } from 'react';
import { useBlocker } from 'react-router';

/** State of a blocker that holds a navigation until the owner answers */
const BLOCKED_STATE = 'blocked';

/**
 * @typedef {object} LeaveGuard
 * @property {boolean} isAsking - Whether a navigation waits for the owner to stay or leave.
 * @property {() => void} stay - Cancels the navigation.
 * @property {() => void} leave - Goes on with the navigation, the changes lost.
 */

/**
 * Asks before the owner leaves a form with unsaved changes: a link of the admin, Back or Cancel
 * waits for an answer, and the browser asks before a reload or a closed tab.
 *
 * @param {Object} [params]
 * @param {boolean} [params.when=false] - Whether the form has unsaved changes.
 * @returns {LeaveGuard} Whether a navigation waits, and the functions that answer.
 */
const useLeaveGuard = ({ when = false } = {}) => {
  const shouldBlock = when === true;
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!shouldBlock) return undefined;

    const askBeforeUnload = event => {
      event.preventDefault();
      // Older browsers ask only when the event holds a return value
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', askBeforeUnload);

    return () => window.removeEventListener('beforeunload', askBeforeUnload);
  }, [shouldBlock]);

  const isAsking = blocker.state === BLOCKED_STATE;

  return {
    isAsking,
    stay: () => {
      if (isAsking) blocker.reset();
    },
    leave: () => {
      if (isAsking) blocker.proceed();
    }
  };
};

export default useLeaveGuard;
