// Dependencies
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

// Components
import ConfirmDialog from '../confirm-dialog';
import ControlsCard from './controls-card';
import DescriptionCard from './description-card';
import FormAlert from './form-alert';
import FormHeader from './form-header';
import IdentityCard from './identity-card';
import PictureField from './picture-field';
import PreviewCard from './preview-card';
import RequestError from '../request-error';
import SaveBar from './save-bar';
import Toast from '../toast';

// Hooks
import useLeaveGuard from './hooks/useLeaveGuard';
import usePluginForm from './hooks/usePluginForm';
import usePluginSave from './hooks/usePluginSave';

// Constants
import { PLUGINS_PATH } from '../../utils/admin-paths/constants';
import {
  CONFLICT_TEXTS, FIELD_IDS, LEAVE_DIALOG, SAVED_MESSAGE_KEY, TOAST_ACTION_TEXT
} from './constants';

// Utils
import { getPluginTitle } from 'pedalboards-frontend/src/utils/plugin-title';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { Env } from '../../utils';
import { toEditPluginPath } from '../../utils/admin-paths';
import { buildSitePluginUrl } from '../../utils/site-plugin-url';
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
 * Form that adds a plugin or edits one: its identity, its description and author, its controls,
 * a preview as the site shows it and its picture, with a bar that saves at the bottom. The
 * problems show once a save is tried, and the first one takes the focus. Leaving with unsaved
 * changes asks first. A created plugin opens in its edit form; an edited one shows a toast.
 *
 * @param {PluginFormProps} props
 * @returns {import('react').ReactElement} The form.
 */
const PluginForm = ({ plugin = null, isNew = false, savedMessage = '' }) => {
  const navigate = useNavigate();
  const {
    values, isDirty, hasTried, errors, problemCount, setField, addCategories, removeCategory,
    addPort, setPort, removePort, markTried, reset
  } = usePluginForm({ plugin, isNew });
  const [savedPlugin, setSavedPlugin] = useState(plugin);
  const [toastMessage, setToastMessage] = useState(savedMessage);
  const [createdPlugin, setCreatedPlugin] = useState(null);
  const leaveGuard = useLeaveGuard({ when: isDirty });

  const handleSaved = nextPlugin => {
    const message = toSavedMessage({ name: getPluginTitle(nextPlugin), isNew });

    reset(nextPlugin);
    setSavedPlugin(nextPlugin);
    if (isNew) {
      setCreatedPlugin({ id: nextPlugin._id, message });
      return;
    }
    setToastMessage(message);
  };

  const {
    isSaving, conflictId, errorMessage, save
  } = usePluginSave({ plugin: savedPlugin, isNew, onSaved: handleSaved });

  // A created plugin opens in its edit form once the form holds no change, so that the leave
  // guard, registered above, lets the navigation go
  useEffect(() => {
    if (createdPlugin === null || isDirty) return;

    navigate(toEditPluginPath(createdPlugin.id), {
      replace: true,
      state: { [SAVED_MESSAGE_KEY]: createdPlugin.message }
    });
  }, [createdPlugin, isDirty, navigate]);

  const shownErrors = toShownErrors({ errors, hasTried, picture: values.picture });
  const showsSummary = hasTried && problemCount > 0 && conflictId === '';
  // A change makes the message of the last save stale
  const shownToast = isDirty ? '' : toastMessage;
  const pluginId = isNew ? '' : savedPlugin?._id ?? '';
  const currentPictureUrl = isNonBlankText(savedPlugin?.screenshotUrl)
    ? savedPlugin.screenshotUrl
    : '';
  const siteUrl = isNew ? '' : buildSitePluginUrl({ siteUrl: Env.get('frontend'), id: pluginId });

  const handleSubmit = event => {
    event.preventDefault();
    if (isSaving) return;

    markTried();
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
        {conflictId !== '' && (
          <FormAlert title={CONFLICT_TEXTS.title}>
            {CONFLICT_TEXTS.start}
            {' '}
            <code>{conflictId}</code>
            {CONFLICT_TEXTS.middle}
            {' '}
            <Link to={toEditPluginPath(conflictId)}>{CONFLICT_TEXTS.link}</Link>
            {CONFLICT_TEXTS.end}
          </FormAlert>
        )}
        {showsSummary && <FormAlert>{toProblemSummary(problemCount)}</FormAlert>}
        <RequestError message={errorMessage} />
      </div>
      <div className="plugin-form-columns">
        <div className="plugin-form-main">
          <IdentityCard
            values={values}
            errors={shownErrors}
            pluginId={pluginId}
            onFieldChange={setField}
            onAddCategories={addCategories}
            onRemoveCategory={removeCategory}
          />
          <DescriptionCard values={values} onFieldChange={setField} />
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
        </aside>
      </div>
      <SaveBar
        status={toSaveStatus({
          problemCount, hasTried, isDirty, isSaving, isNew
        })}
        isNew={isNew}
        isSaving={isSaving}
      />
      <Toast
        message={shownToast}
        actionText={TOAST_ACTION_TEXT}
        actionTo={PLUGINS_PATH}
        onDismiss={() => setToastMessage('')}
      />
      <ConfirmDialog
        isOpen={leaveGuard.isAsking}
        title={LEAVE_DIALOG.title}
        description={toLeaveDescription({ name: toShownName(values), isNew })}
        cancelText={LEAVE_DIALOG.stay}
        confirmText={LEAVE_DIALOG.leave}
        onCancel={leaveGuard.stay}
        onConfirm={leaveGuard.leave}
      />
    </form>
  );
};

export default PluginForm;
