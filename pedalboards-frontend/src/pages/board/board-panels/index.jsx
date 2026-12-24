// Dependencies
import { Fragment } from 'react';

// Hooks
import useMediaQuery from '../../../hooks/useMediaQuery';

// Constants
import { SIDE_BY_SIDE_ORDER, STACKED_ORDER, STACKED_PANELS_QUERY } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link BoardPanels}.
 *
 * @typedef {Object} BoardPanelsProps
 * @property {import('react').ReactNode} [rack=null] - Rack of the catalogue.
 * @property {import('react').ReactNode} [selectedPedal=null] - Panel of the selected pedal.
 * @property {import('react').ReactNode} [installList=null] - What to install, if anything.
 */

/**
 * Panels under the chain of the visitor's own board. Where they fit side by side, the selected
 * pedal and what to install stand on the right of the rack, and are read after it. On a narrower
 * screen, they are stacked, and the selected pedal comes before the rack. The order of the
 * elements changes with the layout, so that the keyboard and the screen readers follow what the
 * screen shows. The panels keep their state when the layout changes, since React moves them by
 * their key.
 *
 * @param {BoardPanelsProps} props
 */
const BoardPanels = ({ rack = null, selectedPedal = null, installList = null }) => {
  const isStacked = useMediaQuery(STACKED_PANELS_QUERY);
  const panels = { rack, selectedPedal, installList };
  const order = isStacked ? STACKED_ORDER : SIDE_BY_SIDE_ORDER;

  return (
    <div className={isStacked ? 'board-panels' : 'board-panels is-side-by-side'}>
      {order.map(name => <Fragment key={name}>{panels[name]}</Fragment>)}
    </div>
  );
};

export default BoardPanels;
