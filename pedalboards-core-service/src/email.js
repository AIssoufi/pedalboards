// Emails of the accounts, sent by Resend (decision 0017): the sign-in link, a decision on a
// proposal, the author role granted, a public pedalboard hidden or shown again, and the account
// deleted. Each one is short and plain, in the colors of the site, with a text version, and holds
// no image: it reads the same with the images of the mail app off.
import {
	ADMIN_MY_PLUGINS_PATH,
	ADMIN_PROPOSAL_PATH,
	BOARD_PAGE_PATH_START,
	CONTACT_ADDRESS,
	DECISIONS,
	EMAIL_COLORS,
	EMAIL_FONTS,
	RESEND_API_URL,
	SITE_MY_BOARDS_PATH,
	SITE_NAME,
	SITE_PLUGIN_PATH,
	SITE_SIGN_IN_PATH
} from './constants.js';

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

/**
 * @callback Notify
 * @param {Email | null} email - Email to send; nothing is sent without one.
 * @returns {Promise<boolean>} Whether the provider accepted it. It never rejects.
 */

/**
 * A button of an email, which the text version writes as its address.
 *
 * @typedef {object} EmailAction
 * @property {string} text - Text of the button.
 * @property {string} url - Address it opens.
 */

/** Raised when the email provider refuses an email: the sign-in route answers 500 */
export class EmailError extends Error {
	name = 'EmailError';
}

/** Why a member gets the emails of their account, under each of them */
const ACCOUNT_REASON = `You get this email because of your account on ${SITE_NAME}.`;

/** Separator of the signature of the text version, which mail apps recognise */
const TEXT_SIGNATURE_SEPARATOR = '-- ';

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
 * Writes a text in HTML, each of its lines on its own line.
 *
 * @param {string} text - Text, such as a note of the owner.
 * @returns {string} The escaped text, its line breaks as `<br>`.
 */
const toHtmlLines = text => escapeHtml(text).replaceAll(/\r?\n/g, '<br>');

/**
 * Writes the HTML version of an email: the name of the site, the heading, the paragraphs, the note
 * of the owner, the button, then why the member gets it. Its styles are inline and its layout is
 * a table, as mail apps read them.
 *
 * @param {Object} params
 * @param {string} params.subject - Subject, the title of the page.
 * @param {string} params.heading - Heading.
 * @param {string[]} params.paragraphs - Paragraphs, in plain text.
 * @param {string | null} params.note - Note of the owner, quoted after the paragraphs.
 * @param {EmailAction | null} params.action - Button.
 * @param {string} params.reason - Why the member gets it.
 * @returns {string} The HTML.
 */
const toEmailHtml = ({ subject, heading, paragraphs, note, action, reason }) => {
	const { page, card, line, text, muted, accent, onAccent } = EMAIL_COLORS;
	const paragraphStyle = 'margin: 0 0 16px;';
	const blocks = [
		`<p style="margin: 0 0 24px; font-family: ${EMAIL_FONTS.display}; font-size: 18px; font-weight: 700;">`
			+ `<span style="color: ${accent};">&#9679;</span> ${SITE_NAME}</p>`,
		`<h1 style="margin: 0 0 16px; font-family: ${EMAIL_FONTS.display}; font-size: 22px; line-height: 1.3;">`
			+ `${escapeHtml(heading)}</h1>`,
		...paragraphs.map(paragraph => `<p style="${paragraphStyle}">${escapeHtml(paragraph)}</p>`)
	];
	if (note) {
		blocks.push(`<blockquote style="margin: 0 0 16px; padding: 12px 16px; background-color: ${page}; `
			+ `border-left: 3px solid ${accent}; border-radius: 6px;">${toHtmlLines(note)}</blockquote>`);
	}
	if (action) {
		const url = escapeHtml(action.url);
		blocks.push(
			`<p style="margin: 24px 0 16px;"><a href="${url}" style="display: inline-block; padding: 12px 20px; `
				+ `color: ${onAccent}; background-color: ${accent}; border-radius: 14px; font-weight: 600; `
				+ `text-decoration: none;">${escapeHtml(action.text)}</a></p>`,
			`<p style="margin: 0; color: ${muted}; font-size: 13px;">Or open this address: `
				+ `<a href="${url}" style="color: ${text}; word-break: break-all;">${url}</a></p>`
		);
	}
	return [
		'<!DOCTYPE html>',
		'<html lang="en">',
		'<head>',
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width, initial-scale=1">',
		'<meta name="color-scheme" content="light">',
		`<title>${escapeHtml(subject)}</title>`,
		'</head>',
		`<body style="margin: 0; padding: 0; background-color: ${page};">`,
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${page};">`,
		'<tr><td align="center" style="padding: 32px 16px;">',
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; `
			+ `background-color: ${card}; border: 1px solid ${line}; border-radius: 18px;">`,
		`<tr><td style="padding: 28px 32px; color: ${text}; font-family: ${EMAIL_FONTS.body}; font-size: 15px; `
			+ 'line-height: 1.55;">',
		...blocks,
		'</td></tr>',
		'</table>',
		`<p style="max-width: 520px; margin: 16px 0 0; color: ${muted}; font-family: ${EMAIL_FONTS.body}; `
			+ `font-size: 12px;">${escapeHtml(reason)}</p>`,
		'</td></tr>',
		'</table>',
		'</body>',
		'</html>'
	].join('\n');
};

/**
 * Writes the text version of an email, with the same parts as its HTML version: the button
 * becomes its text and its address.
 *
 * @param {Object} params
 * @param {string} params.heading - Heading.
 * @param {string[]} params.paragraphs - Paragraphs.
 * @param {string | null} params.note - Note of the owner, quoted with `> `.
 * @param {EmailAction | null} params.action - Button.
 * @param {string} params.reason - Why the member gets it.
 * @returns {string} The text.
 */
const toEmailText = ({ heading, paragraphs, note, action, reason }) => [
	SITE_NAME,
	heading,
	...paragraphs,
	...(note ? [note.split(/\r?\n/).map(noteLine => `> ${noteLine}`).join('\n')] : []),
	...(action ? [`${action.text}: ${action.url}`] : []),
	`${TEXT_SIGNATURE_SEPARATOR}\n${reason}`
].join('\n\n');

/**
 * Writes an email of the accounts in both versions.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the recipient.
 * @param {string} params.subject - Subject line.
 * @param {string} params.heading - Heading, at the top of the email.
 * @param {string[]} [params.paragraphs] - Paragraphs, in plain text.
 * @param {string | null} [params.note] - Note of the owner, quoted after the paragraphs.
 * @param {EmailAction | null} [params.action] - Button, left out without an address.
 * @param {string} [params.reason] - Why the member gets it, under the email.
 * @returns {Email} The email.
 */
export const renderEmail = ({
	to, subject, heading, paragraphs = [], note = null, action = null, reason = ACCOUNT_REASON
}) => {
	const parts = { heading, paragraphs, note: note || null, action: action?.url ? action : null, reason };
	return { to, subject, text: toEmailText(parts), html: toEmailHtml({ subject, ...parts }) };
};

/**
 * Builds an address of the site or of the admin, or nothing without its origin.
 *
 * @param {Object} params
 * @param {string | undefined} params.origin - Origin, such as `https://pedalboards.issoufi.fr`.
 * @param {string} params.path - Path, which starts with a slash.
 * @returns {string | null} The address.
 */
const toAddress = ({ origin, path }) => (origin ? `${origin}${path}` : null);

/**
 * Writes the email that carries a sign-in link.
 *
 * @param {Object} params
 * @param {string} params.to - Address that asked for the link.
 * @param {string} params.url - Sign-in link, which works once, for 15 minutes.
 * @returns {Email} The email.
 */
export const toSignInEmail = ({ to, url }) => renderEmail({
	to,
	subject: `Your sign-in link for ${SITE_NAME}`,
	heading: `Sign in to ${SITE_NAME}`,
	paragraphs: ['Open this link to sign in. It works once, for 15 minutes.'],
	action: { text: `Sign in to ${SITE_NAME}`, url },
	reason: 'You get this email because someone asked for a sign-in link with this address. '
		+ 'If it was not you, ignore it: no account changes without the link.'
});

/**
 * Writes the email that tells the author of a proposal the decision of the owner. An approval
 * links to the plugin on the site, and tells a member that it made them a plugin author; a request
 * for changes links to the proposal, and a refusal to the plugins of the author, with the note.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the author.
 * @param {string} params.decision - One of DECISIONS.
 * @param {string} params.pluginId - Id of the plugin.
 * @param {string} params.pluginName - Name of the plugin.
 * @param {string} params.submissionId - Id of the proposal.
 * @param {boolean} params.isUpdate - Whether it proposed changes to a live plugin.
 * @param {string | null} [params.note] - Note of the owner.
 * @param {boolean} [params.becomesAuthor=false] - Whether the approval made the member a plugin author.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @param {string} [params.adminOrigin] - Origin of the admin.
 * @returns {Email | null} The email, or nothing for an unknown decision.
 */
export const toDecisionEmail = ({
	to, decision, pluginId, pluginName, submissionId, isUpdate, note = null, becomesAuthor = false, siteOrigin, adminOrigin
}) => {
	const proposal = isUpdate ? `your changes to ${pluginName}` : `your plugin ${pluginName}`;
	// A request for changes already says "changes" for what the owner asks.
	const proposalToChange = isUpdate ? `your update of ${pluginName}` : proposal;
	const myPlugins = { text: 'Open your plugins', url: toAddress({ origin: adminOrigin, path: ADMIN_MY_PLUGINS_PATH }) };
	switch (decision) {
		case DECISIONS.approve:
			return renderEmail({
				to,
				subject: isUpdate ? `Your changes to ${pluginName} are live` : `${pluginName} is live on ${SITE_NAME}`,
				heading: isUpdate ? `Your changes to ${pluginName} are live` : `${pluginName} is live`,
				paragraphs: [
					`The owner approved ${proposal}: it is on the site now.`,
					...(becomesAuthor ? ['You are now a plugin author: you can propose changes to your plugins from your plugins page.'] : [])
				],
				action: {
					text: 'See it on the site',
					url: toAddress({ origin: siteOrigin, path: `${SITE_PLUGIN_PATH}/${encodeURIComponent(pluginId)}` })
				}
			});
		case DECISIONS.askChanges:
			return renderEmail({
				to,
				subject: `Changes asked on ${proposalToChange}`,
				heading: `The owner asked for changes to ${proposalToChange}`,
				paragraphs: ['Change your proposal as the note says, then send it again.'],
				note,
				action: {
					text: 'Open your proposal',
					url: toAddress({ origin: adminOrigin, path: `${ADMIN_PROPOSAL_PATH}/${encodeURIComponent(submissionId)}` })
				}
			});
		case DECISIONS.reject:
			return renderEmail({
				to,
				subject: isUpdate ? `Your changes to ${pluginName} were not accepted` : `Your plugin ${pluginName} was not accepted`,
				heading: `The owner did not accept ${proposal}`,
				paragraphs: ['The site did not change. Their note says why.'],
				note,
				action: myPlugins
			});
		default:
			return null;
	}
};

/**
 * Writes the email that tells a member that the owner made them a plugin author.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the member.
 * @param {string} [params.adminOrigin] - Origin of the admin.
 * @returns {Email} The email.
 */
export const toAuthorRoleEmail = ({ to, adminOrigin }) => renderEmail({
	to,
	subject: `You can now propose plugins on ${SITE_NAME}`,
	heading: 'You are a plugin author',
	paragraphs: ['The owner made you a plugin author: you can propose plugins, and changes to your own plugins.'],
	action: { text: 'Open your plugins', url: toAddress({ origin: adminOrigin, path: ADMIN_MY_PLUGINS_PATH }) }
});

/**
 * Writes the email that tells the author of a public pedalboard that the owner hid it, with their
 * reason and the address to appeal (E2 of
 * docs/decisions/0024-design-decisions-of-the-member-accounts.md).
 *
 * @param {Object} params
 * @param {string} params.to - Address of the author.
 * @param {string} params.boardName - Name of the board.
 * @param {string} params.reason - Why the owner hid it.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @returns {Email} The email.
 */
export const toBoardHiddenEmail = ({ to, boardName, reason, siteOrigin }) => renderEmail({
	to,
	subject: `Your pedalboard ${boardName} is hidden`,
	heading: `The owner hid ${boardName}`,
	paragraphs: [
		'Its public page no longer shows to anyone: its link answers that the page is not found. The board stays in your account.',
		`Their reason is below. To appeal, write to ${CONTACT_ADDRESS}.`
	],
	note: reason,
	action: { text: 'Open your pedalboards', url: toAddress({ origin: siteOrigin, path: SITE_MY_BOARDS_PATH }) }
});

/**
 * Writes the email that tells the author of a hidden pedalboard that the owner showed it again.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the author.
 * @param {string} params.boardName - Name of the board.
 * @param {string} params.slug - Slug of its public page.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @returns {Email} The email.
 */
export const toBoardShownEmail = ({ to, boardName, slug, siteOrigin }) => renderEmail({
	to,
	subject: `Your pedalboard ${boardName} is public again`,
	heading: `${boardName} is public again`,
	paragraphs: ['The owner showed your pedalboard again: its link works for everyone.'],
	action: { text: 'See it on the site', url: toAddress({ origin: siteOrigin, path: `${BOARD_PAGE_PATH_START}${slug}` }) }
});

/**
 * Writes the email that tells a member that the owner suspended their account, with the reason and
 * the address to contest it (E2 of docs/decisions/0024-design-decisions-of-the-member-accounts.md).
 * It has no button: a suspended member cannot sign in.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the member.
 * @param {string} params.reason - Why the owner suspended them.
 * @returns {Email} The email.
 */
export const toSuspensionEmail = ({ to, reason }) => renderEmail({
	to,
	subject: `Your ${SITE_NAME} account is suspended`,
	heading: 'Your account is suspended',
	paragraphs: [
		'The owner suspended your account: you are signed out and cannot sign in, your public pedalboards no longer show to anyone, and your proposals are paused.',
		`Their reason is below. To contest it, write to ${CONTACT_ADDRESS}.`
	],
	note: reason
});

/**
 * Writes the email that tells a suspended member that the owner restored their account.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the member.
 * @param {string} [params.siteOrigin] - Origin of the site.
 * @returns {Email} The email.
 */
export const toRestorationEmail = ({ to, siteOrigin }) => renderEmail({
	to,
	subject: `Your ${SITE_NAME} account is active again`,
	heading: 'Your account is active again',
	paragraphs: ['The owner restored your account: you can sign in again, and your public pedalboards show to everyone again.'],
	action: { text: 'Sign in', url: toAddress({ origin: siteOrigin, path: SITE_SIGN_IN_PATH }) }
});

/**
 * Writes the email that confirms the deletion of an account, to its former address.
 *
 * @param {Object} params
 * @param {string} params.to - Address of the deleted account.
 * @returns {Email} The email.
 */
export const toAccountDeletedEmail = ({ to }) => renderEmail({
	to,
	subject: `Your ${SITE_NAME} account is deleted`,
	heading: 'Your account is deleted',
	paragraphs: [
		'Your profile, your sign-in methods, your pedalboards, your favourites and your open proposals are erased.',
		'The plugins approved on the site stay, credited to a former member. You can create a new account at any time.'
	],
	reason: `You get this email because the ${SITE_NAME} account of this address was deleted.`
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

/**
 * Builds the function that sends the notices of the accounts: a decision, a role, a deletion. Their
 * failure never undoes what they tell: it is logged, without the address, and the request goes on.
 *
 * @param {Object} [params]
 * @param {SendEmail} [params.sendEmail] - Sender; nothing is sent without one, as in tests.
 * @param {(message: string) => void} [params.log] - Logger of the failures; console.error by default.
 * @returns {Notify} The function.
 */
export const createNotifier = ({ sendEmail, log = console.error } = {}) => async (email) => {
	if (!sendEmail || !email?.to) {
		return false;
	}
	try {
		await sendEmail(email);
		return true;
	} catch (error) {
		log(`The email "${email.subject}" could not be sent: ${error.message}`);
		return false;
	}
};
