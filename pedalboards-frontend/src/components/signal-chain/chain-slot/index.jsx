// Dependencies
import { Link } from 'react-router';

// Components
import GhostPedal from '../../ghost-pedal';

// Hooks
import useFocusAfterMove from './hooks/useFocusAfterMove';

// Constants
import { GHOST_PEDAL_TONES } from '../../ghost-pedal/constants';
import {
  BYPASS_TEXT,
  EARLIER_ICON_PATH,
  LATER_ICON_PATH,
  MAX_DRAWN_KNOB_COUNT,
  MOVE_OFFSETS,
  ON_TEXT,
  REMOVE_BUTTON_CLASS,
  REMOVE_ICON_PATH,
  SLOT_ICON_SIZE,
  SLOT_ICON_VIEW_BOX
} from './constants';

// Utils
import { buildPluginPathname } from '../../../utils/plugin-pathname';
import { getPluginTitle } from '../../../utils/plugin-title';
import { isNonBlankText } from '../../../utils/text';
import { formatPosition } from '../utils';
import { buildBypassLabel, pickPedalPicture } from './utils';

// Style
import './style.scss';

// Slot given no pedal, which shows a drawn pedal without a name
const EMPTY_SLOT = Object.freeze({ id: '', isOn: true, plugin: null });

/**
 * Calls a handler of the props, when the parent gave one.
 *
 * @param {unknown} handler - Handler to call.
 * @param {unknown} value - Value to call it with.
 */
const call = (handler, value) => {
  if (typeof handler === 'function') handler(value);
};

/**
 * Draws a line icon of a slot button.
 *
 * @param {string} path - Path of the icon, in 24 by 24.
 * @returns {import('react').ReactElement} The icon, hidden from screen readers.
 */
const renderIcon = path => (
  <svg width={SLOT_ICON_SIZE} height={SLOT_ICON_SIZE} viewBox={SLOT_ICON_VIEW_BOX} aria-hidden="true" focusable="false">
    <path d={path} />
  </svg>
);

/**
 * Props of {@link ChainSlot}.
 *
 * @typedef {Object} ChainSlotProps
 * @property {import('../utils').ChainSlot} [slot] - Pedal of the slot and its plugin.
 * @property {number} [index=0] - Place of the pedal in the chain, from 0.
 * @property {number} [count=1] - Number of pedals of the chain, which ends the moves.
 * @property {boolean} [isSelected=false] - Whether the side panel shows this pedal.
 * @property {boolean} [isAfterBypass=false] - Whether the pedal before it is bypassed, which dims
 *   the cable that reaches it.
 * @property {boolean} [isReadOnly=false] - Whether the chain is a shared one: its state shows
 *   without a button, and the slot has no move nor remove buttons.
 * @property {boolean} [isLinked=false] - Whether the pedal links to the page of its plugin, rather
 *   than selecting it. The slot then renders inside a router.
 * @property {(id: string) => void} [onSelect] - Called with the id of the plugin when the pedal is
 *   clicked.
 * @property {(id: string) => void} [onToggleBypass] - Called with the id when the pill is clicked.
 * @property {(move: { id: string, offset: number }) => void} [onMove] - Called with the id and -1
 *   or 1 to move the pedal earlier or later.
 * @property {(id: string) => void} [onRemove] - Called with the id to take the pedal out.
 */

/**
 * Slot of a pedal in the signal chain: its place and its state, ON or BYPASS, the pedal, which
 * selects it or links to its plugin, and the buttons that move it along the chain or take it out. A bypassed pedal is
 * faded. A move button at an end of the chain stays focusable but does nothing, and a move keeps
 * the focus on its button.
 *
 * @param {ChainSlotProps} props
 */
const ChainSlot = ({
  slot = EMPTY_SLOT,
  index = 0,
  count = 1,
  isSelected = false,
  isAfterBypass = false,
  isReadOnly = false,
  isLinked = false,
  onSelect,
  onToggleBypass,
  onMove,
  onRemove
}) => {
  const { earlierRef, laterRef, keepFocus } = useFocusAfterMove();
  const { id, isOn, plugin } = slot ?? EMPTY_SLOT;
  const title = getPluginTitle(plugin);
  const picture = pickPedalPicture(plugin);
  const isFirst = index === 0;
  const isLast = index >= count - 1;
  const stateText = isOn ? ON_TEXT : BYPASS_TEXT;
  const slotClassName = [
    'chain-slot',
    isSelected && 'chain-slot-selected',
    !isOn && 'chain-slot-bypassed',
    isAfterBypass && 'chain-slot-after-bypass'
  ].filter(Boolean).join(' ');

  const move = ({ offset, isAtEnd }) => {
    if (isAtEnd) return;
    keepFocus(offset);
    call(onMove, { id, offset });
  };

  const pedal = (
    <>
      <span className="chain-slot-picture">
        {/* The title under it names the pedal */}
        {picture
          ? <img src={picture.url} alt="" width={picture.width} height={picture.height} loading="lazy" />
          : (
            <GhostPedal
              className="chain-slot-drawn"
              tone={GHOST_PEDAL_TONES.STRONG}
              knobCount={Math.min(plugin?.controlPorts?.length ?? 0, MAX_DRAWN_KNOB_COUNT)}
              label={isNonBlankText(plugin?.brand) ? plugin.brand : ''}
              name={title}
            />
          )}
      </span>
      <span className="chain-slot-title">{title}</span>
    </>
  );

  return (
    <li className={slotClassName}>
      <div className="chain-slot-top">
        <span className="chain-slot-position">{formatPosition(index)}</span>
        {isReadOnly
          ? <span className="chain-slot-state">{stateText}</span>
          : (
            <button
              type="button"
              className="chain-slot-state"
              aria-label={buildBypassLabel({ title, isOn })}
              onClick={() => call(onToggleBypass, id)}
            >
              {stateText}
            </button>
          )}
      </div>
      {isLinked
        ? <Link className="chain-slot-pedal" to={buildPluginPathname(id)}>{pedal}</Link>
        : (
          <button type="button" className="chain-slot-pedal" aria-pressed={isSelected} onClick={() => call(onSelect, id)}>
            {pedal}
          </button>
        )}
      {!isReadOnly && (
        <div className="chain-slot-actions">
          <button
            ref={earlierRef}
            type="button"
            className="chain-slot-action"
            aria-label={`Move ${title} earlier`}
            aria-disabled={isFirst || undefined}
            onClick={() => move({ offset: MOVE_OFFSETS.EARLIER, isAtEnd: isFirst })}
          >
            {renderIcon(EARLIER_ICON_PATH)}
          </button>
          <button
            ref={laterRef}
            type="button"
            className="chain-slot-action"
            aria-label={`Move ${title} later`}
            aria-disabled={isLast || undefined}
            onClick={() => move({ offset: MOVE_OFFSETS.LATER, isAtEnd: isLast })}
          >
            {renderIcon(LATER_ICON_PATH)}
          </button>
          <button
            type="button"
            className={`chain-slot-action ${REMOVE_BUTTON_CLASS}`}
            aria-label={`Remove ${title}`}
            onClick={() => call(onRemove, id)}
          >
            {renderIcon(REMOVE_ICON_PATH)}
          </button>
        </div>
      )}
    </li>
  );
};

export default ChainSlot;
