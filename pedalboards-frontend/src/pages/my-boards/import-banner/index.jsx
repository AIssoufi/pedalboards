// Constants
import {
  ADDING_TEXT, IMPORT_ICON_PATH, IMPORT_ICON_SIZE, IMPORT_ICON_VIEW_BOX, SKIP_TEXT
} from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';
import { buildImportAction, buildImportText, buildImportTitle } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link ImportBanner}.
 *
 * @typedef {Object} ImportBannerProps
 * @property {number} [count=1] - Number of boards that the browser keeps.
 * @property {boolean} [isBusy=false] - Whether they are being added: the add button does nothing
 *   until it ends.
 * @property {string} [error=''] - Why adding them failed, read out at once; none when blank.
 * @property {() => void} [onSkip] - Called by "Not now".
 * @property {() => void} [onImport] - Called by the add button.
 */

/**
 * Calls a handler of the props, when the parent gave one.
 *
 * @param {unknown} handler - Handler to call.
 */
const call = (handler) => {
  if (typeof handler === 'function') handler();
};

/**
 * Banner above the pedalboards of the account, after a sign-in, when the browser keeps a board
 * that the account lacks: it offers to add it to the account, or to leave it for now.
 *
 * @param {ImportBannerProps} props
 */
const ImportBanner = ({
  count = 1, isBusy = false, error = '', onSkip, onImport
}) => (
  <section className="import-banner" aria-label={buildImportTitle(count)}>
    <svg
      className="import-banner-icon"
      width={IMPORT_ICON_SIZE}
      height={IMPORT_ICON_SIZE}
      viewBox={IMPORT_ICON_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      <path d={IMPORT_ICON_PATH} />
    </svg>
    <div className="import-banner-texts">
      <p className="import-banner-title">{buildImportTitle(count)}</p>
      <p className="import-banner-text">{buildImportText(count)}</p>
      <p className="import-banner-error" role="alert">{isNonBlankText(error) ? error : ''}</p>
    </div>
    <div className="import-banner-actions">
      <button type="button" className="import-banner-skip" onClick={() => call(onSkip)}>{SKIP_TEXT}</button>
      <button
        type="button"
        className="import-banner-add"
        aria-disabled={isBusy || undefined}
        onClick={() => {
          if (!isBusy) call(onImport);
        }}
      >
        {isBusy ? ADDING_TEXT : buildImportAction(count)}
      </button>
    </div>
  </section>
);

export default ImportBanner;
