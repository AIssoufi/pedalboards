// Constants
import { SHARED_NOTICE } from './constants';

/**
 * Builds the notice of a shared board, which warns that copying it replaces the visitor's own
 * pedalboard when that one has pedals.
 *
 * @param {number} ownPedalCount - Number of pedals of the visitor's own pedalboard.
 * @returns {string} Such as "Read only: copy it to change it. Copying it replaces your pedalboard
 *   of 3 pedals."
 */
export const buildSharedNotice = (ownPedalCount) => {
  const hasOwnPedals = Number.isInteger(ownPedalCount) && ownPedalCount > 0;
  if (!hasOwnPedals) return SHARED_NOTICE;

  const noun = ownPedalCount === 1 ? 'pedal' : 'pedals';
  return `${SHARED_NOTICE} Copying it replaces your pedalboard of ${ownPedalCount} ${noun}.`;
};
