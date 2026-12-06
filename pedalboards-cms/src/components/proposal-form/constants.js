/** Kinds of a proposal, as the API gives them */
export const PROPOSAL_KINDS = Object.freeze({ new: 'new', update: 'update' });

/** Status of a proposal that the owner sent back for changes */
export const CHANGES_REQUESTED_STATUS = 'changes_requested';

/** Statuses of a proposal that its author may still fix and send again */
export const OPEN_PROPOSAL_STATUSES = Object.freeze(['pending', CHANGES_REQUESTED_STATUS]);

/** Title of the form of a new plugin */
export const PROPOSE_TITLE = 'Propose a plugin';

/** Step of the trail that leads back to the author space */
export const AUTHOR_SPACE_CRUMB = 'My plugins';

/** Sentence under the title: what happens once the form is sent */
export const PROPOSAL_SUBTITLES = Object.freeze({
  [PROPOSAL_KINDS.new]: 'The owner reviews your plugin before it appears in the library.',
  [PROPOSAL_KINDS.update]: 'Your changes go live once the owner approves them.'
});

/** Text of the button that sends the form */
export const SUBMIT_TEXTS = Object.freeze({
  [PROPOSAL_KINDS.new]: 'Send for review',
  [PROPOSAL_KINDS.update]: 'Send changes for review'
});

/** Status of the bar while the form is sent */
export const SENDING_TEXT = 'Sending…';

/** What leaving the form loses */
export const LEAVE_DESCRIPTION = 'Your proposal is not sent: what you typed is lost if you leave.';

/** Message of an answer that names no proposal after a send */
export const NO_PROPOSAL_MESSAGE = 'The service gave no proposal back';

/** Name of the form field that names the live plugin that a proposal changes */
export const PLUGIN_ID_FIELD = 'pluginId';

/** End of the toast once a proposal is sent: the answer of the owner comes by email */
export const SENT_EMAIL_TEXT = 'You get an email when the owner answers.';
