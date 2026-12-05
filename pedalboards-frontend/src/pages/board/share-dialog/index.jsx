// Dependencies
import { useId, useRef, useState } from 'react';

// Components
import ModalDialog from '../../../components/modal-dialog';

// Constants
import {
  COPIED_TEXT, COPY_STATES, COPY_STATUS_TEXTS, COPY_TEXT, LINK_LABEL, SHARE_DESCRIPTION, SHARE_TITLE
} from './constants';

// Style
import './style.scss';

/**
 * Props of {@link ShareDialog}.
 *
 * @typedef {Object} ShareDialogProps
 * @property {string} [link=''] - Shared link of the pedalboard.
 * @property {() => void} [onClose] - Called to close the dialog.
 */

/**
 * Dialog that shares the pedalboard: its link in a read-only field, and a button that copies it,
 * which then reads "Copied". When the browser blocks the copy, the link is selected for the
 * keyboard to copy, and the status region says so.
 *
 * @param {ShareDialogProps} props
 */
const ShareDialog = ({ link = '', onClose }) => {
  const inputId = useId();
  const inputRef = useRef(null);
  const [copyState, setCopyState] = useState(COPY_STATES.IDLE);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopyState(COPY_STATES.COPIED);
    } catch {
      // No clipboard, or a refused one: the visitor copies the selected link
      inputRef.current?.focus();
      inputRef.current?.select();
      setCopyState(COPY_STATES.FAILED);
    }
  };

  return (
    <ModalDialog title={SHARE_TITLE} description={SHARE_DESCRIPTION} onClose={onClose}>
      <div className="share-dialog-field">
        <label className="share-dialog-label" htmlFor={inputId}>{LINK_LABEL}</label>
        <div className="share-dialog-row">
          <input
            ref={inputRef}
            id={inputId}
            className="share-dialog-link"
            type="text"
            value={link}
            readOnly
            onFocus={event => event.target.select()}
          />
          <button type="button" className="share-dialog-copy" data-autofocus="true" onClick={copy}>
            {copyState === COPY_STATES.COPIED ? COPIED_TEXT : COPY_TEXT}
          </button>
        </div>
      </div>
      <p className="share-dialog-status" role="status">{COPY_STATUS_TEXTS[copyState]}</p>
    </ModalDialog>
  );
};

export default ShareDialog;
