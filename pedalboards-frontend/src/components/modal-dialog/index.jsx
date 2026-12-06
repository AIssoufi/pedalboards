// Dependencies
import { useId } from 'react';

// Hooks
import useModalDialog from './hooks/useModalDialog';

// Constants
import {
  CLOSE_ICON_PATH, CLOSE_ICON_SIZE, CLOSE_ICON_VIEW_BOX, CLOSE_LABEL, TITLE_ICON_SIZE
} from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link ModalDialog}.
 *
 * @typedef {Object} ModalDialogProps
 * @property {string} [title=''] - Title of the dialog, which names it.
 * @property {string} [description=''] - Sentence under the title, which describes the dialog.
 *   None when blank.
 * @property {() => void} [onClose] - Called by the close button and on Escape, for the parent to
 *   stop rendering the dialog.
 * @property {string} [className=''] - Class of the dialog, such as one that widens it.
 * @property {boolean} [isAlert=false] - Whether the dialog asks to confirm an action, such as a
 *   deletion: an `alertdialog` without a close button, whose buttons answer it, Escape cancelling.
 * @property {string} [iconPath=''] - Path of an icon before the title, in 24 by 24, such as a
 *   warning; none when blank.
 * @property {import('react').ReactNode} [children] - Content under the title. Its element marked
 *   with `data-autofocus` takes the focus when the dialog opens, else the close button does.
 */

/**
 * Modal dialog, open while it is rendered: a title, a description, a close button and its content,
 * above a dimmed page that the keyboard cannot reach. Escape closes it too, and the focus goes back
 * to the element that had it. An alert dialog has no close button: its own buttons answer it.
 *
 * @param {ModalDialogProps} props
 */
const ModalDialog = ({
  title = '', description = '', onClose, className = '', isAlert = false, iconPath = '', children
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useModalDialog({ onClose });
  const hasDescription = isNonBlankText(description);
  const hasIcon = isNonBlankText(iconPath);
  const dialogClassName = isNonBlankText(className) ? `modal-dialog ${className}` : 'modal-dialog';

  return (
    <dialog
      ref={dialogRef}
      className={dialogClassName}
      role={isAlert ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
    >
      <div className="modal-dialog-head">
        <div className="modal-dialog-titles">
          <h2 id={titleId} className={hasIcon ? 'modal-dialog-title modal-dialog-title-with-icon' : 'modal-dialog-title'}>
            {hasIcon && (
              <svg
                className="modal-dialog-icon"
                width={TITLE_ICON_SIZE}
                height={TITLE_ICON_SIZE}
                viewBox={CLOSE_ICON_VIEW_BOX}
                aria-hidden="true"
                focusable="false"
              >
                <path d={iconPath} />
              </svg>
            )}
            {title}
          </h2>
          {hasDescription && <p id={descriptionId} className="modal-dialog-description">{description}</p>}
        </div>
        {!isAlert && (
          <button
            type="button"
            className="modal-dialog-close"
            aria-label={CLOSE_LABEL}
            onClick={() => {
              if (typeof onClose === 'function') onClose();
            }}
          >
            <svg
              width={CLOSE_ICON_SIZE}
              height={CLOSE_ICON_SIZE}
              viewBox={CLOSE_ICON_VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={CLOSE_ICON_PATH} />
            </svg>
          </button>
        )}
      </div>
      {children}
    </dialog>
  );
};

export default ModalDialog;
