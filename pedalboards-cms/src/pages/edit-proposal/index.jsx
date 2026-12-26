// Dependencies
import { useParams } from 'react-router';

// Components
import AuthorPageStatus from '../../components/author-page-status';
import ProposalForm from '../../components/proposal-form';

// Hooks
import useMyPlugins from '../../hooks/useMyPlugins';

// Constants
import { MISSING_TEXT, PAGE_TITLE } from './constants';

// Utils
import { findOpenProposal } from './utils';

/**
 * Page of the author space that shows an open proposal of the member, with the note of the owner
 * who asked for changes, and sends it again once fixed.
 *
 * @returns {import('react').ReactElement} The form, or the state of the load.
 */
const EditProposal = () => {
  const { submissionId } = useParams();
  const {
    plugins, submissions, hasLoaded, isLoading, failure, reload
  } = useMyPlugins();
  const proposal = findOpenProposal({ plugins, submissions, id: submissionId });

  if (proposal) {
    // The key mounts a new form for each proposal: the form reads its values once
    return (
      <ProposalForm
        key={proposal.submission.id}
        plugin={proposal.plugin}
        livePlugin={proposal.livePlugin}
        submission={proposal.submission}
        currentPictureUrl={proposal.pictureUrl}
      />
    );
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

export default EditProposal;
