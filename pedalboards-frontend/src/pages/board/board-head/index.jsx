// Dependencies
import { useId } from 'react';

// Constants
import { DEFAULT_BOARD_NAME, MAX_BOARD_NAME_LENGTH } from '../../../redux/board/constants';
import {
  COPY_TO_MINE_TEXT,
  EXPORT_TEXT,
  NAME_LABEL,
  SAVE_TEXT,
  SAVED_TEXT,
  SAVING_TEXT,
  SHARE_TEXT,
  SHARED_EYEBROW
} from './constants';

// Utils
import { toShownBoardName } from '../../../redux/board/utils';
import { buildSharedNotice } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link BoardHead}.
 *
 * @typedef {Object} BoardHeadProps
 * @property {string} [name=''] - Name of the board, as its field holds it.
 * @property {string} [summary=''] - Sentence that counts the pedals.
 * @property {boolean} [isShared=false] - Whether the page shows a shared board: its name shows as
 *   text, and the main action copies it.
 * @property {number} [ownPedalCount=0] - Pedals of the visitor's own board, which copying a shared
 *   one replaces.
 * @property {boolean} [isSaved=false] - Whether the toast reports a save, which the save button
 *   echoes.
 * @property {boolean} [isSaving=false] - Whether a save to the account runs: the save button says
 *   so, and does nothing until it ends.
 * @property {boolean} [isExportDisabled=false] - Whether the board cannot be exported, as its pedals
 *   load or failed to load.
 * @property {(name: string) => void} [onRename] - Called with the name as it is typed.
 * @property {() => void} [onExport] - Called by the export button.
 * @property {() => void} [onShare] - Called by the share button.
 * @property {() => void} [onSave] - Called by the save button of the visitor's own board.
 * @property {() => void} [onCopy] - Called by the button that copies a shared board.
 */

/**
 * Calls a handler of the props, when the parent gave one.
 *
 * @param {unknown} handler - Handler to call.
 * @param {unknown} [value] - Value to call it with.
 */
const call = (handler, value) => {
  if (typeof handler === 'function') handler(value);
};

/**
 * Gives the text of the save button.
 *
 * @param {Object} params
 * @param {boolean} params.isSaving - Whether a save runs.
 * @param {boolean} params.isSaved - Whether the toast reports a save.
 * @returns {string} "Saving…", "Saved" or "Save board".
 */
const pickSaveText = ({ isSaving, isSaved }) => {
  if (isSaving) return SAVING_TEXT;
  return isSaved ? SAVED_TEXT : SAVE_TEXT;
};

/**
 * Head of the builder: the name of the board, in a field that renames it or as the text of a
 * shared board, the count of its pedals, then the buttons that export, share and save it, or copy
 * a shared one.
 *
 * @param {BoardHeadProps} props
 */
const BoardHead = ({
  name = '',
  summary = '',
  isShared = false,
  ownPedalCount = 0,
  isSaved = false,
  isSaving = false,
  isExportDisabled = false,
  onRename,
  onExport,
  onShare,
  onSave,
  onCopy
}) => {
  const inputId = useId();

  return (
    <div className="board-head">
      <div className="board-head-names">
        {isShared
          ? (
            <>
              <p className="board-head-eyebrow">{SHARED_EYEBROW}</p>
              <p className="board-head-name">{toShownBoardName(name)}</p>
            </>
          )
          : (
            <>
              <label className="board-head-eyebrow" htmlFor={inputId}>{NAME_LABEL}</label>
              <input
                id={inputId}
                className="board-head-name board-head-name-field"
                type="text"
                value={name}
                maxLength={MAX_BOARD_NAME_LENGTH}
                placeholder={DEFAULT_BOARD_NAME}
                onChange={event => call(onRename, event.target.value)}
              />
            </>
          )}
        <p className="board-head-summary">{summary}</p>
        {isShared && <p className="board-head-notice">{buildSharedNotice(ownPedalCount)}</p>}
      </div>
      <div className="board-head-actions">
        <button
          type="button"
          className="board-head-action"
          disabled={isExportDisabled}
          onClick={() => call(onExport)}
        >
          {EXPORT_TEXT}
        </button>
        <button type="button" className="board-head-action" onClick={() => call(onShare)}>{SHARE_TEXT}</button>
        {isShared
          ? <button type="button" className="board-head-primary" onClick={() => call(onCopy)}>{COPY_TO_MINE_TEXT}</button>
          : (
            <button
              type="button"
              className="board-head-primary"
              aria-disabled={isSaving || undefined}
              onClick={() => {
                if (!isSaving) call(onSave);
              }}
            >
              {pickSaveText({ isSaving, isSaved })}
            </button>
          )}
      </div>
    </div>
  );
};

export default BoardHead;
