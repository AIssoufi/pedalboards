// Constants
import { BOARD_PATHNAME } from '../../constants/routes';
import {
  BOARD_CHAIN_PARAM, BOARD_NAME_PARAM, BYPASSED_SUFFIX, CHAIN_SEPARATOR, MAX_CHAIN_LENGTH
} from './constants';

// Utils
import { toBoardPedals, toBoardState, toShownBoardName } from '../../redux/board/utils';

/**
 * Reads one pedal of the chain parameter: its id, bypassed when it ends with `~off`.
 *
 * @param {string} entry - Pedal of the parameter, such as `rkr-distortion~off`.
 * @returns {import('../../redux/board/utils').BoardPedal} The pedal, which may be invalid.
 */
const toLinkPedal = (entry) => {
  const text = entry.trim();
  const isBypassed = text.endsWith(BYPASSED_SUFFIX);
  const id = isBypassed ? text.slice(0, -BYPASSED_SUFFIX.length) : text;

  return { id: id.trim(), isOn: !isBypassed };
};

/**
 * Tells whether the URL of the builder is a shared link, which names a chain, rather than the
 * pedalboard of the visitor.
 *
 * @param {URLSearchParams} searchParams - Parameters of the URL.
 * @returns {boolean} True when the URL names a chain, even an empty or invalid one.
 */
export const isBoardLink = searchParams => searchParams?.has(BOARD_CHAIN_PARAM) === true;

/**
 * Reads the pedalboard that a shared link of the builder names. A link may be edited by hand: a
 * missing name takes the default one, a long one is cut, and blank, repeated or extra pedals are
 * dropped, while a chain too long to be one reads as empty. Ids that the API does not know stay
 * here: the page leaves them out once the API answers.
 *
 * @param {URLSearchParams} searchParams - Parameters of the URL.
 * @returns {import('../../redux/board/utils').BoardState} The pedalboard of the link, which no
 *   account holds.
 * @example
 * parseBoardLink(new URLSearchParams('name=Rig&chain=abgate,rkr-distortion~off'));
 * // { name: 'Rig', pedals: [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }],
 * //   accountId: null }
 */
export const parseBoardLink = (searchParams) => {
  const name = searchParams?.get(BOARD_NAME_PARAM) ?? undefined;
  const chain = searchParams?.get(BOARD_CHAIN_PARAM);
  const isReadable = typeof chain === 'string' && chain.length <= MAX_CHAIN_LENGTH;
  const entries = isReadable ? chain.split(CHAIN_SEPARATOR) : [];

  return toBoardState({ name: name?.trim(), pedals: entries.map(toLinkPedal) });
};

/**
 * Builds the query string of a shared link of the builder. The commas between the pedals stay
 * readable, while the name and each id are encoded.
 *
 * @param {Object} params
 * @param {unknown} params.name - Name of the pedalboard; the default name stands in when blank.
 * @param {unknown} params.pedals - Pedals of the chain, in their order.
 * @returns {string} Such as `name=Funky%20wah%20rig&chain=abgate,rkr-distortion~off`.
 */
export const buildBoardSearch = ({ name, pedals }) => {
  const chain = toBoardPedals(pedals)
    .map(({ id, isOn }) => `${encodeURIComponent(id)}${isOn ? '' : BYPASSED_SUFFIX}`)
    .join(CHAIN_SEPARATOR);

  return `${BOARD_NAME_PARAM}=${encodeURIComponent(toShownBoardName(name))}&${BOARD_CHAIN_PARAM}=${chain}`;
};

/**
 * Builds the shared link of a pedalboard, which shows its chain, read only, to anyone who opens it.
 *
 * @param {Object} params
 * @param {string} params.origin - Origin of the site, such as `https://pedalboards.issoufi.fr`.
 * @param {unknown} params.name - Name of the pedalboard.
 * @param {unknown} params.pedals - Pedals of the chain, in their order.
 * @returns {string} The full address of the link.
 * @example
 * buildBoardLink({ origin: 'https://pedalboards.issoufi.fr', name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] });
 * // 'https://pedalboards.issoufi.fr/board?name=Rig&chain=abgate'
 */
export const buildBoardLink = ({ origin, name, pedals }) => `${origin}${BOARD_PATHNAME}?${buildBoardSearch({ name, pedals })}`;
