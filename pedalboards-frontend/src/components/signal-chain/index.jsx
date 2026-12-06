// Components
import ChainSlot from './chain-slot';

// Constants
import {
  CHAIN_LABEL, INPUT_CAPTION, INPUT_TEXT, OUTPUT_CAPTION, OUTPUT_TEXT, PEDALS_LABEL
} from './constants';

// Style
import './style.scss';

// Chain given no pedal
const NO_SLOTS = [];

/**
 * Props of {@link SignalChain}.
 *
 * @typedef {Object} SignalChainProps
 * @property {Array<import('./utils').ChainSlot>} [slots=[]] - Pedals of the chain, in order.
 * @property {string | null} [selectedId=null] - Id of the pedal that the side panel shows.
 * @property {boolean} [isReadOnly=false] - Whether the chain is a shared one, which the visitor
 *   cannot change.
 * @property {boolean} [hasPedalLinks=false] - Whether each pedal links to the page of its plugin,
 *   rather than selecting it. The chain then renders inside a router.
 * @property {(id: string) => void} [onSelect] - Called with the id of a pedal that is clicked.
 * @property {(id: string) => void} [onToggleBypass] - Called with the id of a pedal to bypass or
 *   turn on.
 * @property {(move: { id: string, offset: number }) => void} [onMove] - Called to move a pedal.
 * @property {(id: string) => void} [onRemove] - Called with the id of a pedal to take out.
 * @property {import('react').ReactNode} [children] - Message under the chain, such as the one of
 *   an empty chain.
 * @property {import('react').Ref<HTMLElement>} [ref] - Ref of the region, which takes the focus
 *   once its last pedal is taken out.
 */

/**
 * Tells whether a value is a slot that the chain can draw: an object with an id.
 *
 * @param {unknown} slot - Value to check.
 * @returns {boolean} Whether it is one.
 */
const isChainSlot = slot => typeof slot?.id === 'string' && slot.id !== '';

/**
 * Signal chain of the builder: the input of the guitar, the pedals joined by amber cables, then
 * the output to the amp. A bypassed pedal dims the cable after it, and the chain scrolls sideways
 * when it is wider than the page.
 *
 * @param {SignalChainProps} props
 */
const SignalChain = ({
  slots = NO_SLOTS,
  selectedId = null,
  isReadOnly = false,
  hasPedalLinks = false,
  onSelect,
  onToggleBypass,
  onMove,
  onRemove,
  children,
  ref
}) => {
  const slotList = Array.isArray(slots) ? slots.filter(isChainSlot) : NO_SLOTS;
  const isLastBypassed = slotList.length > 0 && !slotList.at(-1).isOn;

  return (
    <section ref={ref} className="signal-chain" aria-label={CHAIN_LABEL} tabIndex={-1}>
      <div className="signal-chain-scroller">
        <div className="signal-chain-row">
          {/* The name of the list says where the signal enters and leaves */}
          <div className="signal-chain-jack" aria-hidden="true">
            <span className="signal-chain-plug">{INPUT_TEXT}</span>
            <span className="signal-chain-caption">{INPUT_CAPTION}</span>
          </div>
          {slotList.length > 0 && (
            <ol className="signal-chain-slots" aria-label={PEDALS_LABEL}>
              {slotList.map((slot, index) => (
                <ChainSlot
                  key={slot.id}
                  slot={slot}
                  index={index}
                  count={slotList.length}
                  isSelected={slot.id === selectedId}
                  isAfterBypass={index > 0 && !slotList[index - 1].isOn}
                  isReadOnly={isReadOnly}
                  isLinked={hasPedalLinks}
                  onSelect={onSelect}
                  onToggleBypass={onToggleBypass}
                  onMove={onMove}
                  onRemove={onRemove}
                />
              ))}
            </ol>
          )}
          <div
            className={isLastBypassed ? 'signal-chain-cable signal-chain-cable-off' : 'signal-chain-cable'}
            aria-hidden="true"
          />
          <div className="signal-chain-jack" aria-hidden="true">
            <span className="signal-chain-plug">{OUTPUT_TEXT}</span>
            <span className="signal-chain-caption">{OUTPUT_CAPTION}</span>
          </div>
        </div>
      </div>
      {children}
    </section>
  );
};

export default SignalChain;
