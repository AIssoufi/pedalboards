// Constants
import { HIDDEN_BANNER_TEXTS } from './constants';

// Hooks
import useFocusAfterChange from '../hooks/useFocusAfterChange';

// Utils
import { isNonBlankText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link HiddenBoardBanner}.
 *
 * @typedef {Object} HiddenBoardBannerProps
 * @property {string} [reason=''] - Why the owner hid the board.
 * @property {boolean} [isShowing=false] - Whether the board is being shown again.
 * @property {string} [error=''] - Why it was not shown again, read out at once.
 * @property {number} [changeCount=0] - Count of the hidings and showings made on the page: its
 *   button takes the focus once one of them brought the banner, as the button that had it is gone.
 * @property {() => void} [onShow] - Called by "Show it again".
 */

/**
 * Banner that the owner sees above a board they hid (decision P8 of the accounts design): "Hidden
 * from the public", the reason, and "Show it again". Everyone else finds no page at its link.
 *
 * @param {HiddenBoardBannerProps} props
 */
const HiddenBoardBanner = ({
  reason = '',
  isShowing = false,
  error = '',
  changeCount = 0,
  onShow
}) => {
  const buttonRef = useFocusAfterChange(changeCount);

  return (
    <section className="hidden-board-banner" aria-label={HIDDEN_BANNER_TEXTS.REGION_LABEL}>
      <p className="hidden-board-banner-text">
        <strong className="hidden-board-banner-label">{HIDDEN_BANNER_TEXTS.HIDDEN_LABEL}</strong>
        {' '}
        {typeof reason === 'string' ? reason : ''}
      </p>
      <button
        ref={buttonRef}
        type="button"
        className="hidden-board-banner-show"
        aria-disabled={isShowing || undefined}
        onClick={() => {
          if (!isShowing && typeof onShow === 'function') onShow();
        }}
      >
        {isShowing ? HIDDEN_BANNER_TEXTS.SHOWING : HIDDEN_BANNER_TEXTS.SHOW}
      </button>
      <p className="hidden-board-banner-error" role="alert">{isNonBlankText(error) ? error : ''}</p>
    </section>
  );
};

export default HiddenBoardBanner;
