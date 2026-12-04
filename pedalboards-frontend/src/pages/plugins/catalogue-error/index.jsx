// Components
import { GhostPedal } from '../../../components';
import StatePanel from '../state-panel';

// Constants
import { ISSUES_URL } from '../../../constants/repository';
import { GHOST_PEDAL_TONES } from '../../../components/ghost-pedal/constants';
import { STATE_PANEL_TONES } from '../state-panel/constants';
import {
  API_PEDAL_KNOB_COUNT,
  API_PEDAL_LABEL,
  ERROR_BADGE,
  ERROR_TEXT,
  ERROR_TITLE,
  REPORT_TEXT,
  RETRY_TEXT,
  SPARK_ICON_PATH,
  SPARK_ICON_SIZE,
  SPARK_ICON_VIEW_BOX
} from './constants';

// Utils
import { buildFailedRequestText } from './utils';

// Style
import './style.scss';

// The retry ignored without a handler
const ignoreRetry = () => {};

/**
 * Props of {@link CatalogueError}.
 *
 * @typedef {Object} CatalogueErrorProps
 * @property {number} [page] - Page that the failed request asked for.
 * @property {number|null} [status] - HTTP status of its answer, null when none came.
 * @property {() => void} [onRetry] - Called to repeat the failed request.
 */

/**
 * State of a catalogue whose plugins failed to load: an unplugged pedal with a spark between the
 * ends of its cable, the failed request in a small chip, a button that repeats it and a link to
 * report the problem. An alert, which screen readers announce as soon as it shows.
 *
 * @param {CatalogueErrorProps} props
 */
const CatalogueError = ({ page, status, onRetry = ignoreRetry }) => (
  <StatePanel
    tone={STATE_PANEL_TONES.ERROR}
    role="alert"
    art={(
      <div className="catalogue-error-art">
        <GhostPedal
          className="catalogue-error-pedal"
          tone={GHOST_PEDAL_TONES.STRONG}
          knobCount={API_PEDAL_KNOB_COUNT}
          label={API_PEDAL_LABEL}
        />
        <span className="catalogue-error-cable catalogue-error-cable-start" />
        <span className="catalogue-error-plug" />
        <svg
          className="catalogue-error-spark"
          width={SPARK_ICON_SIZE}
          height={SPARK_ICON_SIZE}
          viewBox={SPARK_ICON_VIEW_BOX}
          focusable="false"
        >
          <path d={SPARK_ICON_PATH} />
        </svg>
        <span className="catalogue-error-socket" />
        <span className="catalogue-error-cable" />
      </div>
    )}
    badge={ERROR_BADGE}
    title={ERROR_TITLE}
    text={ERROR_TEXT}
  >
    <p className="catalogue-error-request">{buildFailedRequestText({ page, status })}</p>
    <div className="catalogue-error-actions">
      <button className="catalogue-error-retry" type="button" onClick={onRetry}>{RETRY_TEXT}</button>
      <a className="catalogue-error-report" href={ISSUES_URL}>{REPORT_TEXT}</a>
    </div>
  </StatePanel>
);

export default CatalogueError;
