// Dependencies
import { useId } from 'react';
import { Link } from 'react-router';

// Constants
import { BYPASS_TEXT, ON_TEXT } from '../../../components/signal-chain/chain-slot/constants';
import {
  META_SEPARATOR, NO_SELECTION_TEXT, OPEN_CONTROLS_TEXT, PANEL_HEADING, POSITION_LABEL, STATE_LABEL
} from './constants';

// Utils
import { toPluginCategories } from '../../../utils/plugin-categories';
import { buildPluginPathname } from '../../../utils/plugin-pathname';
import { getPluginTitle } from '../../../utils/plugin-title';
import { isNonBlankText } from '../../../utils/text';
import { formatPosition } from '../../../components/signal-chain/utils';

// Style
import './style.scss';

/**
 * Props of {@link SelectedPedal}.
 *
 * @typedef {Object} SelectedPedalProps
 * @property {import('../../../components/signal-chain/utils').ChainSlot | null} [slot=null] - Pedal that the visitor selected in
 *   the chain, none before a click.
 * @property {number} [index=0] - Place of the pedal in the chain, from 0.
 */

/**
 * Side panel of the builder: the pedal selected in the chain, with its brand and category, its
 * place and its state, and a link to the page of its plugin. Before a selection, it says how to
 * make one.
 *
 * @param {SelectedPedalProps} props
 */
const SelectedPedal = ({ slot = null, index = 0 }) => {
  const headingId = useId();
  const title = getPluginTitle(slot?.plugin);
  const [category] = toPluginCategories(slot?.plugin?.categories);
  const meta = [slot?.plugin?.brand, category].filter(isNonBlankText).map(text => text.trim()).join(META_SEPARATOR);
  const hasPage = isNonBlankText(slot?.id);

  return (
    <aside className="selected-pedal" aria-labelledby={headingId}>
      <h2 id={headingId} className="selected-pedal-heading">{PANEL_HEADING}</h2>
      {slot
        ? (
          <div className="selected-pedal-body">
            <div>
              <p className="selected-pedal-name">{title}</p>
              {meta && <p className="selected-pedal-meta">{meta}</p>}
            </div>
            <dl className="selected-pedal-facts">
              <div className="selected-pedal-fact">
                <dt>{POSITION_LABEL}</dt>
                <dd>{formatPosition(index)}</dd>
              </div>
              <div className="selected-pedal-fact">
                <dt>{STATE_LABEL}</dt>
                <dd className={slot.isOn ? 'selected-pedal-on' : 'selected-pedal-off'}>{slot.isOn ? ON_TEXT : BYPASS_TEXT}</dd>
              </div>
            </dl>
            {hasPage && (
              <Link
                className="selected-pedal-link"
                to={buildPluginPathname(slot.id)}
                aria-label={`${OPEN_CONTROLS_TEXT} of ${title}`}
              >
                {OPEN_CONTROLS_TEXT}
              </Link>
            )}
          </div>
        )
        : <p className="selected-pedal-empty">{NO_SELECTION_TEXT}</p>}
    </aside>
  );
};

export default SelectedPedal;
