/** Title of the dialog. */
export const SHARE_TITLE = 'Share this pedalboard';

/** Sentence under the title: what the link shows. */
export const SHARE_DESCRIPTION = 'Anyone with the link sees the chain and the state of each pedal, read only.';

/** Label of the field of the link. */
export const LINK_LABEL = 'Link';

/** Text of the button that copies the link, before and after a copy. */
export const COPY_TEXT = 'Copy';
export const COPIED_TEXT = 'Copied';

/** Outcomes of a copy. */
export const COPY_STATES = Object.freeze({
  IDLE: 'idle',
  COPIED: 'copied',
  FAILED: 'failed'
});

/** What the status region reads after each outcome of a copy. */
export const COPY_STATUS_TEXTS = Object.freeze({
  [COPY_STATES.IDLE]: '',
  [COPY_STATES.COPIED]: 'Link copied',
  [COPY_STATES.FAILED]: 'The browser blocked the copy: the link is selected, copy it with the keyboard.'
});
