// Dependencies
import { useId } from 'react';

// Components
import BoardButton from '../../board-button';
import ExternalLinkIcon from '../../external-link-icon';
import HeartIcon from '../../heart-icon';

// Constants
import { OFFICIAL_PAGE_TEXT } from '../../../constants/plugin-facts';
import { BOARD_BUTTON_VARIANTS } from '../../board-button/constants';
import { COMPARE_TEXT, FAVOURITE_TEXT } from './constants';

// Utils
import { parseOfficialUrl } from '../../../utils/official-page';
import { buildOfficialPageText } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link DetailsActions}.
 *
 * @typedef {Object} DetailsActionsProps
 * @property {string | null} [officialUrl] - Official page of the plugin. No link without an http or
 *   https address: a sentence says that none is known.
 * @property {string | null} [packageName] - Name of the download that holds the plugin with others,
 *   which a second sentence says. No such sentence without a text other than spaces.
 * @property {boolean} [isOnBoard=false] - Whether the plugin is on the pedalboard: its button is
 *   then pressed and reads "On your board".
 * @property {() => void} [onBoardToggle] - Called when the board button is clicked. No button
 *   without it.
 * @property {boolean} [isFavourite=false] - Whether the plugin is a favourite: its button is then
 *   pressed and its heart filled.
 * @property {() => void} [onFavouriteToggle] - Called when the favourite button is clicked. No
 *   button without it.
 * @property {boolean} [isCompared=false] - Whether the plugin is in the compare selection: its
 *   button is then pressed.
 * @property {() => void} [onCompareToggle] - Called when the compare button is clicked. No button
 *   without it.
 */

/**
 * Actions of the plugin page: the link to its official page, the only one in amber, with the text
 * that names its site and the download to take there, then toggle buttons that put the plugin on the
 * pedalboard, keep it among the favourites and in the compare selection. The pressed states tell
 * where the plugin is; the names of the favourite and compare buttons stay the same, while the board
 * button reads "On your board" once pressed.
 *
 * @param {DetailsActionsProps} props
 */
const DetailsActions = ({
  officialUrl, packageName, isOnBoard = false, onBoardToggle, isFavourite = false,
  onFavouriteToggle, isCompared = false, onCompareToggle
}) => {
  const sentenceId = useId();
  const officialPage = parseOfficialUrl(officialUrl);
  const hasBoardButton = typeof onBoardToggle === 'function';
  const hasFavouriteButton = typeof onFavouriteToggle === 'function';
  const hasCompareButton = typeof onCompareToggle === 'function';

  return (
    <div className="details-actions">
      {officialPage !== null && (
        <a className="details-official-page" href={officialPage.href} target="_blank" rel="noopener noreferrer" aria-describedby={sentenceId}>
          {OFFICIAL_PAGE_TEXT}
          <ExternalLinkIcon />
        </a>
      )}
      <p className="details-official-sentence" id={sentenceId}>
        {buildOfficialPageText({ officialPage, packageName })}
      </p>
      {hasBoardButton && (
        <BoardButton
          className="details-board"
          variant={BOARD_BUTTON_VARIANTS.SECONDARY}
          isOnBoard={isOnBoard}
          onToggle={() => onBoardToggle()}
        />
      )}
      {hasFavouriteButton && (
        <button className="details-action" type="button" aria-pressed={isFavourite === true} onClick={() => onFavouriteToggle()}>
          <HeartIcon className="details-action-heart" />
          {FAVOURITE_TEXT}
        </button>
      )}
      {hasCompareButton && (
        <button className="details-action" type="button" aria-pressed={isCompared === true} onClick={() => onCompareToggle()}>
          {COMPARE_TEXT}
        </button>
      )}
    </div>
  );
};

export default DetailsActions;
