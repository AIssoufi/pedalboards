// Style
import './style.scss';

/**
 * Props of {@link ChainSlotPlaceholder}.
 *
 * @typedef {Object} ChainSlotPlaceholderProps
 * @property {boolean} [isReadOnly=false] - Whether the chain is a shared one, whose slots have no
 *   move nor remove buttons.
 */

/**
 * Grey place in the shape of a slot of the chain, with a shimmer, that holds the place of a pedal
 * while its plugin loads. Screen readers skip it: the page announces the waiting.
 *
 * @param {ChainSlotPlaceholderProps} props
 */
const ChainSlotPlaceholder = ({ isReadOnly = false }) => (
  <li className="chain-slot-placeholder" aria-hidden="true">
    <span className="chain-slot-placeholder-top">
      <span className="chain-slot-placeholder-position" />
      <span className="chain-slot-placeholder-state" />
    </span>
    <span className="chain-slot-placeholder-pedal">
      <span className="chain-slot-placeholder-picture" />
      <span className="chain-slot-placeholder-title" />
    </span>
    {!isReadOnly && (
      <span className="chain-slot-placeholder-actions">
        <span className="chain-slot-placeholder-action" />
        <span className="chain-slot-placeholder-action" />
        <span className="chain-slot-placeholder-action" />
      </span>
    )}
  </li>
);

export default ChainSlotPlaceholder;
