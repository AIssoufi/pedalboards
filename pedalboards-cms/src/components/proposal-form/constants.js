// Constants
import {
  MAX_PROPOSED_CATEGORIES, MAX_PROPOSED_TEXT_LENGTHS
} from '../../../../pedalboards-core-service/src/proposal-limits';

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

/** Messages of the rules that a proposal adds to the form, the lengths of the texts aside */
export const PROPOSAL_ERRORS = Object.freeze({
  categoryTooLong: `Use ${MAX_PROPOSED_TEXT_LENGTHS.category} characters at most for each category.`,
  tooManyCategories: `Use ${MAX_PROPOSED_CATEGORIES} categories at most.`,
  avatarNotHttps: 'Enter a full address that starts with https://.'
});

/** Sentence of the bar for the changes to a live plugin that change nothing */
export const NOTHING_TO_SEND_TEXT = 'Nothing to send: change at least one field first.';

/** HTTP status of a proposal with a field that the API refuses */
export const REFUSED_FIELD_STATUS = 400;

/** Sentence of the bar for a field that the API refuses, since its own message names no field */
export const REFUSED_FIELD_MESSAGE = 'Could not send your proposal: one of its fields was refused. Check the fields, then send it again.';

/** Name of the form field that names the live plugin that a proposal changes */
export const PLUGIN_ID_FIELD = 'pluginId';

/** End of the toast once a proposal is sent: the answer of the owner comes by email */
export const SENT_EMAIL_TEXT = 'You get an email when the owner answers.';
