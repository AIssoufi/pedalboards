// Dependencies
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';

// Components
import ConfirmDialog from '../confirm-dialog';

// Hooks
import usePluginDelete from './hooks/usePluginDelete';

// Constants
import { GHOST_PEDAL_TONES } from 'pedalboards-frontend/src/components/ghost-pedal/constants';
import { CONFIRM_TONES } from '../confirm-dialog/constants';
import {
  DELETE_DESCRIPTION, DELETE_TEXT, DIALOG_KNOB_COUNT, KEEP_TEXT
} from './constants';

// Utils
import { pickPictureUrl } from '../../utils/plugin-picture-url';
import { isPluginObject, toDeleteQuestion } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} DeletePluginDialogProps
 * @property {Object|null} [plugin=null] - Plugin to delete, as the API gives it; the dialog shows
 *   while there is one.
 * @property {() => void} [onKeep] - Called by "Keep it" and Escape, once no delete runs.
 * @property {(plugin: Object) => void} [onDeleted] - Called with the plugin once the API deleted
 *   it.
 */

/**
 * The open dialog, which keeps the state of the delete of its plugin.
 *
 * @param {DeletePluginDialogProps} props
 * @returns {import('react').ReactElement} The dialog.
 */
const OpenDeleteDialog = ({ plugin, onKeep, onDeleted }) => {
  const { isDeleting, errorMessage, deletePlugin } = usePluginDelete({ plugin, onDeleted });
  const pictureUrl = pickPictureUrl(plugin);

  const handleKeep = () => {
    if (typeof onKeep === 'function') onKeep();
  };

  return (
    <ConfirmDialog
      isOpen
      title={toDeleteQuestion(plugin)}
      description={DELETE_DESCRIPTION}
      cancelText={KEEP_TEXT}
      confirmText={DELETE_TEXT}
      tone={CONFIRM_TONES.DANGER}
      isBusy={isDeleting}
      error={errorMessage}
      media={pictureUrl ? (
        <img className="delete-plugin-dialog-picture" src={pictureUrl} alt="" />
      ) : (
        <GhostPedal
          className="delete-plugin-dialog-pedal"
          tone={GHOST_PEDAL_TONES.STRONG}
          knobCount={DIALOG_KNOB_COUNT}
        />
      )}
      onCancel={handleKeep}
      onConfirm={deletePlugin}
    />
  );
};

/**
 * Dialog that asks before a plugin is deleted, beside the picture of its pedal: "Keep it" has the
 * focus first, and the red "Delete plugin" deletes it through the API. A failed delete shows its
 * message and keeps the dialog open. It renders nothing without a plugin.
 *
 * @param {DeletePluginDialogProps} props - The plugin and the callbacks.
 * @returns {import('react').ReactElement|null} The dialog, or nothing.
 */
const DeletePluginDialog = ({ plugin = null, onKeep, onDeleted }) => {
  if (!isPluginObject(plugin)) return null;

  // The key gives each plugin a delete of its own, without the error of the previous one
  return (
    <OpenDeleteDialog key={plugin._id} plugin={plugin} onKeep={onKeep} onDeleted={onDeleted} />
  );
};

export default DeletePluginDialog;
