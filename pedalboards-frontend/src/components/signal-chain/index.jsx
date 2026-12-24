// Components
import LoadError from '../load-error';
import ChainSlot from './chain-slot';
import ChainSlotPlaceholder from './chain-slot-placeholder';

// Constants
import {
  CHAIN_LABEL, INPUT_CAPTION, INPUT_TEXT, LOAD_ERROR_TEXT, OUTPUT_CAPTION, OUTPUT_TEXT,
  PEDALS_LABEL
} from './constants';

// Style
import './style.scss';

// Chain given no pedal
const NO_SLOTS = [];

/**
 * Props of {@link SignalChain}.
 *
 * @typedef {Object} SignalChainProps
 * @property {Array<import('./utils').ChainSlot>} [slots=[]] - Pedals of the chain, in order. One
 *   that loads shows as a grey place, which screen readers skip: the page announces the waiting.
 * @property {string | null} [selectedId=null] - Id of the pedal that the side panel shows.
 * @property {boolean} [isReadOnly=false] - Whether the chain is a shared one, which the visitor
 *   cannot change.
 * @property {boolean} [hasPedalLinks=false] - Whether each pedal links to the page of its plugin,
 *   rather than selecting it. The chain then renders inside a router.
 * @property {boolean} [hasFailed=false] - Whether some pedals failed to load: an alert says so
 *   under the chain, with a button to ask for them again.
 * @property {(id: string) => void} [onSelect] - Called with the id of a pedal that is clicked.
 * @property {(id: string) => void} [onToggleBypass] - Called with the id of a pedal to bypass or
 *   turn on.
 * @property {(move: { id: string, offset: number }) => void} [onMove] - Called to move a pedal.
 * @property {(id: string) => void} [onRemove] - Called with the id of a pedal to take out.
 * @property {() => void} [onRetry] - Called by the button that asks again for the pedals. The
 *   button leaves with the failure: the parent moves the focus, for example to the region.
 * @property {import('react').ReactNode} [children] - Message under the chain, such as the one of
 *   an empty chain.
 * @property {import('react').Ref<HTMLElement>} [ref] - Ref of the region, which takes the focus
 *   once its last pedal is taken out, or once its pedals are asked for again.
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
 * the output to the amp. A bypassed pedal dims the cable after it, a pedal that loads greys it, and
 * the chain scrolls sideways when it is wider than the page.
 *
 * @param {SignalChainProps} props
 */
const SignalChain = ({
  slots = NO_SLOTS,
  selectedId = null,
  isReadOnly = false,
  hasPedalLinks = false,
  hasFailed = false,
  onSelect,
  onToggleBypass,
  onMove,
  onRemove,
  onRetry,
  children,
  ref
}) => {
  const slotList = Array.isArray(slots) ? slots.filter(isChainSlot) : NO_SLOTS;
  const isLoading = slotList.some(slot => slot.isLoading);
  // A list of grey places alone has nothing to read, not even its name
  const hasOnlyPlaces = slotList.every(slot => slot.isLoading);
  const isLastBypassed = slotList.length > 0 && !slotList.at(-1).isOn;
  const endCableClassName = [
    'signal-chain-cable',
    isLoading && 'signal-chain-cable-loading',
    !isLoading && isLastBypassed && 'signal-chain-cable-off'
  ].filter(Boolean).join(' ');

  const renderSlot = (slot, index) => {
    if (slot.isLoading) return <ChainSlotPlaceholder key={slot.id} isReadOnly={isReadOnly} />;

    return (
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
    );
  };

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
            <ol className="signal-chain-slots" aria-label={PEDALS_LABEL} aria-hidden={hasOnlyPlaces || undefined}>
              {slotList.map(renderSlot)}
            </ol>
          )}
          <div className={endCableClassName} aria-hidden="true" />
          <div className="signal-chain-jack" aria-hidden="true">
            <span className="signal-chain-plug">{OUTPUT_TEXT}</span>
            <span className="signal-chain-caption">{OUTPUT_CAPTION}</span>
          </div>
        </div>
      </div>
      {hasFailed && (
        <div className="signal-chain-error">
          <LoadError text={LOAD_ERROR_TEXT} onRetry={onRetry} />
        </div>
      )}
      {children}
    </section>
  );
};

export default SignalChain;
