// Dependencies
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

// Components
import ConfirmDialog from '../confirm-dialog';
import ControlsCard from '../plugin-form/controls-card';
import DescriptionCard from '../plugin-form/description-card';
import FactsCard from '../plugin-form/facts-card';
import FormAlert from '../plugin-form/form-alert';
import FormHeader from '../plugin-form/form-header';
import IdentityCard from '../plugin-form/identity-card';
import OwnerNote from './owner-note';
import PictureField from '../plugin-form/picture-field';
import PreviewCard from '../plugin-form/preview-card';
import RequestError from '../request-error';
import SaveBar from '../plugin-form/save-bar';

// Hooks
import useLeaveGuard from '../plugin-form/hooks/useLeaveGuard';
import useProposalForm from './hooks/useProposalForm';
import useProposalSend from './hooks/useProposalSend';

// Constants
import { FIELD_IDS, LEAVE_DIALOG } from '../plugin-form/constants';
import { MY_PLUGINS_PATH } from '../../utils/admin-paths/constants';
import {
  AUTHOR_SPACE_CRUMB, CHANGES_REQUESTED_STATUS, LEAVE_DESCRIPTION, NOTHING_TO_SEND_TEXT
} from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { Env } from '../../utils';
import { toSavedMessageState } from '../../utils/saved-message';
import { buildSitePluginUrl } from '../../utils/site-plugin-url';
import {
  toFirstProblemId, toProblemSummary, toShownErrors, toShownName
} from '../plugin-form/utils';
import { toProposalSetup, toSendStatus, toSentMessage } from './utils';

// Style: the layout of the plugin form, whose cards this form shows
import '../plugin-form/style.scss';

/**
 * Props of ProposalForm.
 *
 * @typedef {Object} ProposalFormProps
 * @property {Object | null} [plugin] - Values the form starts from: a live plugin for its changes,
 *   or the fields of the proposal sent again. Without them, the form proposes a new plugin.
 * @property {Object | null} [livePlugin] - Plugin of the site that a proposal sent again changes,
 *   which tells whether it still changes something; the first send starts from it, in `plugin`.
 * @property {Object | null} [submission] - Proposal sent again, with its status and the note of
 *   the owner.
 * @property {string} [currentPictureUrl=''] - Picture shown until the member chooses another.
 */

/**
 * Form of the author space, which sends a plugin for review: a new plugin, changes to a live
 * plugin of the member, or a proposal fixed and sent again. It shows the cards of the plugin form,
 * the note of the owner who asked for changes, and leads back to the author space once sent.
 *
 * @param {ProposalFormProps} props
 * @returns {import('react').ReactElement} The form.
 */
const ProposalForm = ({
  plugin = null, livePlugin = null, submission = null, currentPictureUrl = ''
}) => {
  const navigate = useNavigate();
  const setup = toProposalSetup({ plugin, submission });
  const {
    values, isDirty, hasTried, errors, problemCount, hasChanges, setField, addCategories,
    removeCategory, toggleSystem, toggleFormat, addPort, setPort, removePort, markTried, reset
  } = useProposalForm({
    plugin,
    livePlugin: setup.isUpdate && setup.isFirstSend ? plugin : livePlugin,
    hasHeldPicture: submission?.hasImage === true,
    isNew: setup.isNewForm
  });
  const [sentMessage, setSentMessage] = useState('');
  const leaveGuard = useLeaveGuard({ when: isDirty });

  // The sent form drops its changes, so that the leave guard lets it go to the author space
  const handleSent = () => {
    setSentMessage(toSentMessage(toShownName(values)));
    reset(plugin);
  };

  const { isSending, errorMessage, send } = useProposalSend({
    submission, fixedPluginId: setup.fixedPluginId, author: plugin?.author, onSent: handleSent
  });

  // The form leaves once it holds no change; it replaces the entry, since Back must not open a
  // form that is sent
  useEffect(() => {
    if (sentMessage === '' || isDirty) return;

    navigate(MY_PLUGINS_PATH, { replace: true, state: toSavedMessageState(sentMessage) });
  }, [sentMessage, isDirty, navigate]);

  const shownErrors = toShownErrors({ errors, hasTried, picture: values.picture });
  const showsSummary = hasTried && problemCount > 0;
  const showsNothingToSend = hasTried && problemCount === 0 && !hasChanges;
  const isChangesRequested = submission?.status === CHANGES_REQUESTED_STATUS;
  const pictureUrl = isNonBlankText(currentPictureUrl) ? currentPictureUrl : '';
  const siteUrl = setup.isUpdate
    ? buildSitePluginUrl({ siteUrl: Env.get('frontend'), id: setup.fixedPluginId })
    : '';

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSending) return;

    markTried();
    if (problemCount > 0) {
      document.getElementById(toFirstProblemId({ errors, values }))?.focus();
      return;
    }
    if (hasChanges) send(values);
  };

  return (
    <form className="plugin-form proposal-form" noValidate onSubmit={handleSubmit}>
      <div className="plugin-form-head">
        <FormHeader
          pluginTitle={setup.pluginTitle}
          isDirty={isDirty}
          listPath={MY_PLUGINS_PATH}
          listCrumb={AUTHOR_SPACE_CRUMB}
          title={setup.title}
          subtitle={setup.subtitle}
        />
        {isChangesRequested && <OwnerNote note={submission.note} decidedAt={submission.decidedAt} />}
        {showsSummary && <FormAlert>{toProblemSummary(problemCount)}</FormAlert>}
        {showsNothingToSend && <FormAlert>{NOTHING_TO_SEND_TEXT}</FormAlert>}
        <RequestError message={errorMessage} />
      </div>
      <div className="plugin-form-columns">
        <div className="plugin-form-main">
          <IdentityCard
            values={values}
            errors={shownErrors}
            pluginId={setup.fixedPluginId}
            onFieldChange={setField}
            onAddCategories={addCategories}
            onRemoveCategory={removeCategory}
          />
          <DescriptionCard values={values} errors={shownErrors} onFieldChange={setField} />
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
          <PreviewCard values={values} currentPictureUrl={pictureUrl} siteUrl={siteUrl} />
          <PictureField
            id={FIELD_IDS.picture}
            picture={values.picture}
            isNew={setup.isNewForm}
            error={shownErrors.picture}
            onChange={picture => setField({ field: 'picture', value: picture })}
          />
        </aside>
      </div>
      <SaveBar
        status={toSendStatus({
          problemCount, hasTried, isDirty, isSending
        })}
        isNew={setup.isNewForm}
        isSaving={isSending}
        cancelTo={MY_PLUGINS_PATH}
        submitText={setup.submitText}
      />
      <ConfirmDialog
        isOpen={leaveGuard.isAsking}
        title={LEAVE_DIALOG.title}
        description={LEAVE_DESCRIPTION}
        cancelText={LEAVE_DIALOG.stay}
        confirmText={LEAVE_DIALOG.leave}
        onCancel={leaveGuard.stay}
        onConfirm={leaveGuard.leave}
      />
    </form>
  );
};

export default ProposalForm;
