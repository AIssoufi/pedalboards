// Dependencies
import { Link } from 'react-router';

// Constants
import { CLEAR_TEXT, COMPARE_LINK_TEXT, TRAY_LABEL } from './constants';

// Utils
import { buildComparePath } from '../../utils/compare-link';
import { buildSelectedCount, joinItemNames, toNamedItems } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link CompareTray}.
 *
 * @typedef {Object} CompareTrayProps
 * @property {Array<import('../../redux/compare/utils').CompareItem>} [items=[]] - Plugins of the
 *   compare selection, the oldest first.
 * @property {() => void} [onClear] - Called by the "Clear" button, to empty the selection.
 */

/**
 * Tray of the compare selection, which sticks to the bottom of the screen as soon as one plugin is
 * ticked: it counts and names the plugins, such as "2 selected abGate, Distortion", empties the
 * selection, and links to the page that compares them side by side, whose address names them so
 * that it can be shared. It renders nothing for an empty selection.
 *
 * @param {CompareTrayProps} props
 */
const CompareTray = ({ items = [], onClear }) => {
  const namedItems = toNamedItems(items);
  if (namedItems.length === 0) return null;

  const comparePath = buildComparePath(namedItems.map(item => item.id));

  return (
    <section className="compare-tray" aria-label={TRAY_LABEL}>
      <p className="compare-tray-text">
        <strong>{buildSelectedCount(namedItems.length)}</strong>
        {' '}
        <span className="compare-tray-names">{joinItemNames(namedItems)}</span>
      </p>
      <div className="compare-tray-actions">
        <button
          type="button"
          className="compare-tray-clear"
          onClick={() => {
            if (typeof onClear === 'function') onClear();
          }}
        >
          {CLEAR_TEXT}
        </button>
        <Link className="compare-tray-link" to={comparePath}>{COMPARE_LINK_TEXT}</Link>
      </div>
    </section>
  );
};

export default CompareTray;
