// Constants
import { MAX_BOARD_PEDAL_COUNT } from '../../redux/board/constants';
import { MAX_PLUGIN_ID_LENGTH } from '../plugin-id/constants';

/** Parameter of a shared link of the builder that names the pedalboard: `/board?name=Rig`. */
export const BOARD_NAME_PARAM = 'name';

/**
 * Parameter of a shared link of the builder that lists the chain, from the guitar to the amp:
 * `/board?chain=abgate,rkr-distortion~off`. Its presence makes the page show the shared board.
 */
export const BOARD_CHAIN_PARAM = 'chain';

/** Separates the pedals of the chain in the parameter. */
export const CHAIN_SEPARATOR = ',';

/** Ends a pedal of the chain that is bypassed, such as `rkr-distortion~off`. */
export const BYPASSED_SUFFIX = '~off';

/**
 * Longest chain that the page reads, past which it reads no pedal: the longest id, its suffix and
 * its separator, for each pedal that a board holds.
 */
export const MAX_CHAIN_LENGTH = MAX_BOARD_PEDAL_COUNT * (MAX_PLUGIN_ID_LENGTH + BYPASSED_SUFFIX.length + CHAIN_SEPARATOR.length);
