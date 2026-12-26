// Dependencies
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

// Components
import ConfirmDialog from '../confirm-dialog';
import ConflictAlert from './conflict-alert';
import ControlsCard from './controls-card';
import DeletePluginDialog from '../delete-plugin-dialog';
import DescriptionCard from './description-card';
import FactsCard from './facts-card';
import FormAlert from './form-alert';
import FormHeader from './form-header';
import IdentityCard from './identity-card';
import LineIcon from '../line-icon';
import PictureField from './picture-field';
import PreviewCard from './preview-card';
import SaveBar from './save-bar';
import Toast from '../toast';

// Hooks
import useLeaveGuard from './hooks/useLeaveGuard';
import usePluginForm from './hooks/usePluginForm';
import usePluginSave from './hooks/usePluginSave';

// Constants
import { LINE_ICONS } from '../line-icon/constants';
import { PLUGINS_PATH } from '../../utils/admin-paths/constants';
import {
  DELETE_PLUGIN_TEXT, FIELD_IDS, LEAVE_DIALOG, TOAST_ACTION_TEXT
} from './constants';

// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { Env } from '../../utils';
import { toEditPluginPath } from '../../utils/admin-paths';
import { toSavedMessageState } from '../../utils/saved-message';
import { buildSitePluginUrl } from '../../utils/site-plugin-url';
import { toDeletedMessage } from '../delete-plugin-dialog/utils';
import {
  toFirstProblemId,
  toLeaveDescription,
  toProblemSummary,
  toSavedMessage,
  toSaveStatus,
  toShownErrors,
  toShownName
} from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} PluginFormProps
 * @property {Object|null} [plugin=null] - Plugin to edit, as the API gives it.
 * @property {boolean} [isNew=false] - Whether the form creates a plugin.
 * @property {string} [savedMessage=''] - Message of a save made before the form showed, such as
 *   the creation of the plugin, shown in a toast.
 */

/**
 * Form of the owner that adds a plugin or edits one: its identity, its description and author,
 * where to get it, its controls, a preview as the site shows it and its picture, with a bar that
 * saves at the bottom. The problems show once a save is tried, and the first one takes the focus; a
 * failed save says why in the bar. Leaving with unsaved changes asks first. A created plugin opens
 * in its edit form; an edited one shows a toast. An edited plugin can be deleted, after a dialog
 * that asks first: the list then shows a toast.
 *
 * @param {PluginFormProps} props
 * @returns {import('react').ReactElement} The form.
 */
const PluginForm = ({ plugin = null, isNew = false, savedMessage = '' }) => {
  const navigate = useNavigate();
  const {
    values, isDirty, hasTried, errors, problemCount, setField, addCategories, removeCategory,
    toggleSystem, toggleFormat, addPort, setPort, removePort, markTried, reset
  } = usePluginForm({ plugin, isNew });
  const [savedPlugin, setSavedPlugin] = useState(plugin);
  const [toastMessage, setToastMessage] = useState(savedMessage);
  // Where the form goes once it holds no change: the edit form of a created plugin, or the list
  // after a delete, with the message of its toast
  const [pendingExit, setPendingExit] = useState(null);
  const [isAskingDelete, setIsAskingDelete] = useState(false);
  const leaveGuard = useLeaveGuard({ when: isDirty });

  const handleSaved = nextPlugin => {
    const message = toSavedMessage({ name: getPluginTitle(nextPlugin), isNew });

    reset(nextPlugin);
    setSavedPlugin(nextPlugin);
    if (isNew) {
      setPendingExit({ path: toEditPluginPath(nextPlugin._id), message });
      return;
    }
    setToastMessage(message);
  };

  const {
    isSaving, conflictId, errorMessage, save, clearFailure
  } = usePluginSave({ plugin: savedPlugin, isNew, onSaved: handleSaved });

  // The deleted plugin drops its changes, so that the leave guard lets the form go to the list
  const handleDeleted = deletedPlugin => {
    setIsAskingDelete(false);
    reset(savedPlugin);
    setPendingExit({ path: PLUGINS_PATH, message: toDeletedMessage(deletedPlugin) });
  };

  // The form leaves once it holds no change, so that the leave guard, registered above, lets
  // the navigation go; it replaces the entry, since Back must not open a form that is gone
  useEffect(() => {
    if (pendingExit === null || isDirty) return;

    navigate(pendingExit.path, {
      replace: true,
      state: toSavedMessageState(pendingExit.message)
    });
  }, [pendingExit, isDirty, navigate]);

  const shownErrors = toShownErrors({ errors, hasTried, picture: values.picture });
  const showsSummary = hasTried && problemCount > 0;
  const hasConflict = conflictId !== '';
  const errorAlert = errorMessage !== '' && <FormAlert>{errorMessage}</FormAlert>;
  // A change makes the message of the last save stale
  const shownToast = isDirty ? '' : toastMessage;
  const pluginId = isNew ? '' : savedPlugin?._id ?? '';
  const currentPictureUrl = isNonBlankText(savedPlugin?.screenshotUrl)
    ? savedPlugin.screenshotUrl
    : '';
  const siteUrl = isNew ? '' : buildSitePluginUrl({ siteUrl: Env.get('frontend'), id: pluginId });

  // Another name gives another id, which may be free
  const handleIdentityChange = ({ field, value }) => {
    if (field === 'name' && hasConflict) clearFailure();
    setField({ field, value });
  };

  const handleSubmit = event => {
    event.preventDefault();
    if (isSaving) return;

    markTried();
    clearFailure();
    setToastMessage('');
    if (problemCount > 0) {
      document.getElementById(toFirstProblemId({ errors, values }))?.focus();
      return;
    }
    save(values);
  };

  return (
    <form className="plugin-form" noValidate onSubmit={handleSubmit}>
      <div className="plugin-form-head">
        <FormHeader pluginTitle={isNew ? '' : getPluginTitle(savedPlugin)} isDirty={isDirty} />
        {showsSummary && <FormAlert>{toProblemSummary(problemCount)}</FormAlert>}
      </div>
      <div className="plugin-form-columns">
        <div className="plugin-form-main">
          <IdentityCard
            values={values}
            errors={shownErrors}
            pluginId={pluginId}
            onFieldChange={handleIdentityChange}
            onAddCategories={addCategories}
            onRemoveCategory={removeCategory}
          />
          <DescriptionCard values={values} onFieldChange={setField} />
          <FactsCard
            values={values}
            errors={shownErrors}
            onFieldChange={setField}
            onSystemToggle={toggleSystem}
            onFormatToggle={toggleFormat}
          />
          <ControlsCard
            ports={values.controlPorts}
            errors={shownErrors.controlPorts}
            onAdd={addPort}
            onChange={setPort}
            onRemove={removePort}
          />
        </div>
        <aside className="plugin-form-side">
          <PreviewCard values={values} currentPictureUrl={currentPictureUrl} siteUrl={siteUrl} />
          <PictureField
            id={FIELD_IDS.picture}
            picture={values.picture}
            isNew={isNew}
            error={shownErrors.picture}
            onChange={picture => setField({ field: 'picture', value: picture })}
          />
          {!isNew && (
            <button
              type="button"
              className="btn plugin-form-delete"
              onClick={() => setIsAskingDelete(true)}
            >
              <LineIcon path={LINE_ICONS.trash} />
              {DELETE_PLUGIN_TEXT}
            </button>
          )}
        </aside>
      </div>
      <SaveBar
        status={toSaveStatus({
          problemCount, hasTried, isDirty, isSaving, isNew
        })}
        isNew={isNew}
        isSaving={isSaving}
        alert={hasConflict ? <ConflictAlert conflictId={conflictId} /> : errorAlert}
      >
        <Toast
          message={shownToast}
          actionText={TOAST_ACTION_TEXT}
          actionTo={PLUGINS_PATH}
          isAboveParent
          onDismiss={() => setToastMessage('')}
        />
      </SaveBar>
      <ConfirmDialog
        isOpen={leaveGuard.isAsking}
        title={LEAVE_DIALOG.title}
        description={toLeaveDescription({ name: toShownName(values), isNew })}
        cancelText={LEAVE_DIALOG.stay}
        confirmText={LEAVE_DIALOG.leave}
        onCancel={leaveGuard.stay}
        onConfirm={leaveGuard.leave}
      />
      <DeletePluginDialog
        plugin={isAskingDelete ? savedPlugin : null}
        onKeep={() => setIsAskingDelete(false)}
        onDeleted={handleDeleted}
      />
    </form>
  );
};

export default PluginForm;
