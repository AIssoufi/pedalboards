// Dependencies
import { Navigate, useParams } from 'react-router';

// Components
import AuthorPageStatus from '../../components/author-page-status';
import ProposalForm from '../../components/proposal-form';

// Hooks
import useMyPlugins from '../../hooks/useMyPlugins';

// Constants
import { MISSING_TEXT, PAGE_TITLE } from './constants';

// Utils
import { toEditProposalPath } from '../../utils/admin-paths';
import { pickPictureUrl } from '../../utils/plugin-picture-url';
import { findChangesTarget } from './utils';

/**
 * Page of the author space that proposes changes to a live plugin of the member. A plugin whose
 * changes are already in review opens that proposal instead.
 *
 * @returns {import('react').ReactElement} The form, the redirect, or the state of the load.
 */
const ProposeChanges = () => {
  const { id } = useParams();
  const {
    plugins, submissions, hasLoaded, isLoading, failure, reload
  } = useMyPlugins();
  const { plugin, openUpdateId } = findChangesTarget({ plugins, submissions, id });

  if (openUpdateId !== '') return <Navigate to={toEditProposalPath(openUpdateId)} replace />;

  if (plugin) {
    // The key mounts a new form for each plugin: the form reads its plugin once
    return <ProposalForm key={plugin._id} plugin={plugin} currentPictureUrl={pickPictureUrl(plugin)} />;
  }

  return (
    <AuthorPageStatus
      title={PAGE_TITLE}
      hasLoaded={hasLoaded}
      isLoading={isLoading}
      failure={failure}
      onRetry={reload}
      missingText={MISSING_TEXT}
    />
  );
};

export default ProposeChanges;
