/** Decisions of the owner, as the API names them */
export const DECISIONS = Object.freeze({
  approve: 'approve',
  askChanges: 'ask_changes',
  reject: 'reject'
});

/** Choices of the form, in their order, with their visible names */
export const DECISION_CHOICES = Object.freeze([
  { value: DECISIONS.approve, label: 'Approve and publish' },
  { value: DECISIONS.askChanges, label: 'Ask for changes' },
  { value: DECISIONS.reject, label: 'Reject' }
]);

/** Decisions that need a note, which the author reads */
export const DECISIONS_WITH_NOTE = Object.freeze([DECISIONS.askChanges, DECISIONS.reject]);

/** Title of the card, which names the choices */
export const DECISION_TITLE = 'Your decision';

/** Name of the radio buttons of the choices */
export const CHOICE_INPUT_NAME = 'decision';

/** Longest note, in characters, as the API takes it */
export const MAX_NOTE_LENGTH = 1000;

/** Texts of the form, by decision, for the first name of the author */
export const DECISION_TEXTS = Object.freeze({
  [DECISIONS.approve]: {
    submit: () => 'Approve and publish'
  },
  [DECISIONS.askChanges]: {
    submit: () => 'Send the request',
    noteLabel: firstName => `What should ${firstName} change?`,
    placeholder: firstName => `Sent to ${firstName} by email and shown on their proposal`,
    noteError: firstName => `Tell ${firstName} what to change: they see this note.`
  },
  [DECISIONS.reject]: {
    submit: () => 'Reject the proposal',
    noteLabel: () => 'Why is it rejected?',
    placeholder: firstName => `Sent to ${firstName} by email and shown on their proposal`,
    noteError: firstName => `Tell ${firstName} why: they see this note.`
  }
});

/** Text of the submit button while the decision is sent */
export const SENDING_TEXT = 'Sending…';

/** Text of the button that loads a proposal again after it changed */
export const RELOAD_TEXT = 'Load the proposal again';

/** Status of an answer that refuses a decision on a proposal that changed since it loaded */
export const CONFLICT_STATUS = 409;

/** Text of the form of a proposal whose author is suspended */
export const SUSPENDED_NOTICE = firstName => `${firstName} is suspended: restore their account on the members page before you decide.`;

/** Text of the link to the members page, in the notice of a suspended author */
export const MEMBERS_LINK_TEXT = 'Open the members page';
