// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Constants
import { ACCOUNT_SETTINGS_PATHNAME } from 'pedalboards-frontend/src/constants/routes';
import { SETTINGS_LABEL_END } from './constants';

/**
 * Gives the name that the card shows: the display name of the member, or their email when they
 * have none, as after a first sign-in by link.
 *
 * @param {Object} [member] - The signed-in member, as the API gives them.
 * @param {string} [member.name] - Their display name.
 * @param {string} [member.email] - Their email.
 * @returns {string} The name, trimmed, or an empty text without either.
 * @example
 * readCardName({ name: 'Léa Martin', email: 'lea@example.com' }); // 'Léa Martin'
 * readCardName({ name: '', email: 'lea@example.com' }); // 'lea@example.com'
 */
export const readCardName = (member) => {
  const { name, email } = member ?? {};
  if (isNonBlankText(name)) return name.trim();
  if (isNonBlankText(email)) return email.trim();
  return '';
};

/**
 * Builds the address of the account settings of the site, where the card leads.
 *
 * @param {unknown} siteUrl - Address of the site, such as `https://pedalboards.issoufi.fr`.
 * @returns {string} The address, or an empty text without a valid address of the site.
 * @example
 * buildSettingsAddress('http://localhost:3001'); // 'http://localhost:3001/me/settings'
 * buildSettingsAddress(''); // ''
 */
export const buildSettingsAddress = (siteUrl) => {
  const hasSiteUrl = isNonBlankText(siteUrl) && URL.canParse(ACCOUNT_SETTINGS_PATHNAME, siteUrl);
  return hasSiteUrl ? new URL(ACCOUNT_SETTINGS_PATHNAME, siteUrl).href : '';
};

/**
 * Gives the name of the card as a link: the person, their role, and where it leads.
 *
 * @param {Object} params
 * @param {string} params.name - Name that the card shows.
 * @param {string} [params.roleText] - Their role, as the card shows it, empty without one.
 * @returns {string} The name.
 * @example
 * toSettingsLabel({ name: 'Léa Martin', roleText: 'Owner' }); // 'Léa Martin, Owner: account settings'
 */
export const toSettingsLabel = ({ name, roleText = '' }) => {
  const person = isNonBlankText(roleText) ? `${name}, ${roleText}` : name;
  return `${person}: ${SETTINGS_LABEL_END}`;
};
