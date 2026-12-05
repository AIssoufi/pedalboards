// Constants
import { SIGN_IN_PROVIDERS } from '../../../services/constants';

/** Heading of the card. */
export const FORM_HEADING = 'Sign in';

/** Line under the heading, for a visitor who has no account yet. */
export const FORM_INTRO = 'New here? The same buttons create your account. No password to remember.';

/**
 * Buttons of the providers, in their order in the card, with their text while the page reaches
 * the provider.
 */
export const PROVIDER_BUTTONS = Object.freeze([
  { provider: SIGN_IN_PROVIDERS.GITHUB, label: 'Continue with GitHub', busyLabel: 'Opening GitHub…' },
  { provider: SIGN_IN_PROVIDERS.GOOGLE, label: 'Continue with Google', busyLabel: 'Opening Google…' }
]);

/** Text between the providers and the email form. */
export const DIVIDER_TEXT = 'or with your email';

/** Label and example of the email field. */
export const EMAIL_LABEL = 'Email';
export const EMAIL_PLACEHOLDER = 'you@example.com';

/** Longest email address, that of the standards of mail. */
export const MAX_EMAIL_LENGTH = 254;

/** Button that sends the link, and its text while the link is on its way. */
export const SUBMIT_LABEL = 'Email me a sign-in link';
export const SUBMIT_BUSY_LABEL = 'Sending the link…';

/** Parts of the line under the form, around its two links. */
export const CONSENT_START = 'By continuing, you accept the';
export const TERMS_LINK_TEXT = 'terms of use';
export const CONSENT_MIDDLE = 'and the';
export const PRIVACY_LINK_TEXT = 'privacy policy';
