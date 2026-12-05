// Emails of the accounts, sent by Resend (decision 0017). This file holds the sign-in link only;
// the other emails and their look come with #299.
import { RESEND_API_URL } from './constants.js';

/**
 * @typedef {object} Email
 * @property {string} to - Address of the recipient.
 * @property {string} subject - Subject line.
 * @property {string} text - Plain text version.
 * @property {string} html - HTML version.
 */

/**
 * @callback SendEmail
 * @param {Email} email - Email to send.
 * @returns {Promise<void>} Settles once the provider accepted it.
 */

/** Raised when the email provider refuses an email: the sign-in route answers 500 */
export class EmailError extends Error {
	name = 'EmailError';
}

/**
 * Escapes the characters of a text that HTML reads as markup.
 *
 * @param {string} text - Text to put in HTML.
 * @returns {string} The text, safe inside an element or a quoted attribute.
 */
export const escapeHtml = text => String(text)
	.replaceAll('&', '&amp;')
	.replaceAll('<', '&lt;')
	.replaceAll('>', '&gt;')
	.replaceAll('"', '&quot;')
	.replaceAll("'", '&#39;');

/**
 * Writes the email that carries a sign-in link.
 *
 * @param {Object} params
 * @param {string} params.to - Address that asked for the link.
 * @param {string} params.url - Sign-in link, which works once, for 15 minutes.
 * @returns {Email} The email.
 */
export const toSignInEmail = ({ to, url }) => ({
	to,
	subject: 'Your sign-in link for Pedalboards',
	text: [
		'Open this link to sign in to Pedalboards. It works once, for 15 minutes:',
		'',
		url,
		'',
		'If you did not ask for it, ignore this email: no account changes without the link.'
	].join('\n'),
	html: [
		'<p>Open this link to sign in to Pedalboards. It works once, for 15 minutes:</p>',
		`<p><a href="${escapeHtml(url)}">Sign in to Pedalboards</a></p>`,
		'<p>If you did not ask for it, ignore this email: no account changes without the link.</p>'
	].join('\n')
});

/**
 * Builds the function that sends an email through the API of Resend.
 *
 * @param {Object} params
 * @param {string} params.apiKey - Key of the Resend API, a secret of the Worker.
 * @param {string} params.from - Sender, such as `Pedalboards <no-reply@pedalboards.issoufi.fr>`.
 * @param {typeof fetch} [params.fetcher] - Function that sends the request; fetch by default.
 * @returns {SendEmail} The function.
 */
export const createResendSender = ({ apiKey, from, fetcher = fetch }) => async ({ to, subject, text, html }) => {
	const response = await fetcher(RESEND_API_URL, {
		method: 'POST',
		headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ from, to: [to], subject, text, html })
	});
	if (!response.ok) {
		throw new EmailError(`Resend refused the email with status ${response.status}`);
	}
};
