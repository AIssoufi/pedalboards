// Dependencies
import { useState } from 'react';

// Components
import ModalDialog from '../../../components/modal-dialog';

// Constants
import {
  CANCEL_TEXT,
  CODE_LABEL,
  DOWNLOAD_ERROR_TEXT,
  DOWNLOAD_STATES,
  DOWNLOAD_TEXT,
  DOWNLOADED_PREFIX,
  EXPORT_DESCRIPTION,
  EXPORT_TITLE
} from './constants';

// Utils
import { downloadTextFile } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link ExportDialog}.
 *
 * @typedef {Object} ExportDialogProps
 * @property {string} [json=''] - JSON of the pedalboard.
 * @property {string} [fileName=''] - Name of the downloaded file.
 * @property {() => void} [onClose] - Called to close the dialog.
 */

/**
 * Dialog that exports the pedalboard: its JSON in a box that scrolls, and a button that downloads
 * it as a file, which then names the file.
 *
 * @param {ExportDialogProps} props
 */
const ExportDialog = ({ json = '', fileName = '', onClose }) => {
  const [downloadState, setDownloadState] = useState(DOWNLOAD_STATES.IDLE);

  const download = () => {
    const hasStarted = downloadTextFile({ text: json, fileName });
    setDownloadState(hasStarted ? DOWNLOAD_STATES.DONE : DOWNLOAD_STATES.FAILED);
  };

  const close = () => {
    if (typeof onClose === 'function') onClose();
  };

  return (
    <ModalDialog className="export-dialog" title={EXPORT_TITLE} description={EXPORT_DESCRIPTION} onClose={onClose}>
      {/* The box scrolls when the chain is long, so the keyboard must reach it */}
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex */}
      <pre className="export-dialog-code" role="region" aria-label={CODE_LABEL} tabIndex={0}>{json}</pre>
      <p className="export-dialog-status" role="status">
        {downloadState === DOWNLOAD_STATES.FAILED ? DOWNLOAD_ERROR_TEXT : ''}
      </p>
      <div className="export-dialog-actions">
        <button type="button" className="export-dialog-cancel" onClick={close}>{CANCEL_TEXT}</button>
        <button type="button" className="export-dialog-download" data-autofocus="true" onClick={download}>
          {downloadState === DOWNLOAD_STATES.DONE ? `${DOWNLOADED_PREFIX} ${fileName}` : DOWNLOAD_TEXT}
        </button>
      </div>
    </ModalDialog>
  );
};

export default ExportDialog;
