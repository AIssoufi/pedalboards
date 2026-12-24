import { describe, expect, it, vi } from 'vitest';

import { RESEND_API_URL } from './constants.js';
import {
	createNotifier,
	createResendSender,
	EmailError,
	escapeHtml,
	renderEmail,
	toAccountDeletedEmail,
	toAuthorRoleEmail,
	toBoardHiddenEmail,
	toRestorationEmail,
	toSuspensionEmail,
	toBoardShownEmail,
	toDecisionEmail,
	toSignInEmail
} from './email.js';

const LINK = 'https://pedalboards.issoufi.fr/api/auth/magic-link/verify?token=abc&callbackURL=%2F';

describe('escapeHtml', () => {
	it('escapes the characters of markup', () => {
		expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
	});

	it('leaves plain text as it is', () => {
		expect(escapeHtml('Léa Martin')).toBe('Léa Martin');
	});

	it.each([[42, '42'], [null, 'null'], [undefined, 'undefined']])('turns %s into text', (value, text) => {
		expect(escapeHtml(value)).toBe(text);
	});
});

const SITE = 'https://pedalboards.issoufi.fr';
const ADMIN = 'https://admin.pedalboards.issoufi.fr';

const DECISION = {
	to: 'lea@accounts.test',
	pluginId: 'lm-tape-echo',
	pluginName: 'LM Tape Echo',
	submissionId: 'proposal-1',
	isUpdate: false,
	siteOrigin: SITE,
	adminOrigin: ADMIN
};

describe('renderEmail', () => {
	const EMAIL = renderEmail({
		to: 'lea@accounts.test',
		subject: 'A subject',
		heading: 'A heading',
		paragraphs: ['First paragraph.', 'Second paragraph.'],
		note: 'Keep the XY control.\nPresets use it.',
		action: { text: 'Open it', url: 'https://admin.example/x?a=1&b=2' }
	});

	it('writes the text version with the same parts, the button as its address', () => {
		expect(EMAIL.text).toBe([
			'Pedalboards',
			'A heading',
			'First paragraph.',
			'Second paragraph.',
			'> Keep the XY control.\n> Presets use it.',
			'Open it: https://admin.example/x?a=1&b=2',
			'-- \nYou get this email because of your account on Pedalboards.'
		].join('\n\n'));
	});

	it('writes an HTML page in English, without any image, its styles inline', () => {
		expect(EMAIL.html).toMatch(/^<!DOCTYPE html>\n<html lang="en">/);
		expect(EMAIL.html).toContain('<title>A subject</title>');
		expect(EMAIL.html).not.toMatch(/<img|background-image|url\(/i);
		expect(EMAIL.html).not.toMatch(/<style|class=/);
		expect(EMAIL.html).toContain('<h1 ');
		expect(EMAIL.html).toContain('>A heading</h1>');
		expect(EMAIL.html).toContain('Keep the XY control.<br>Presets use it.</blockquote>');
		expect(EMAIL.html).toContain('href="https://admin.example/x?a=1&amp;b=2"');
	});

	it('escapes every text it is given', () => {
		const email = renderEmail({
			to: 'x@accounts.test', subject: '<b>', heading: '<i>', paragraphs: ['<script>'], note: '<u>', action: { text: '<s>', url: '"><x' }
		});

		expect(email.html).not.toMatch(/<(b|i|script|u|s|x)>/);
		expect(email.html).toContain('&lt;script&gt;');
	});

	it.each([
		['no note and no button', {}],
		['an empty note and a button without an address', { note: '', action: { text: 'Open it', url: null } }]
	])('leaves out the parts it is not given: %s', (title, parts) => {
		const email = renderEmail({ to: 'x@accounts.test', subject: 'S', heading: 'H', ...parts });

		expect(email.text).toBe('Pedalboards\n\nH\n\n-- \nYou get this email because of your account on Pedalboards.');
		expect(email.html).not.toContain('<blockquote');
		expect(email.html).not.toContain('<a ');
	});
});

describe('toSignInEmail', () => {
	it('writes the link in both versions, and says how long it works', () => {
		const email = toSignInEmail({ to: 'lea@accounts.test', url: LINK });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('Your sign-in link for Pedalboards');
		expect(email.text).toContain(`Sign in to Pedalboards: ${LINK}`);
		expect(email.text).toContain('It works once, for 15 minutes');
		expect(email.text).toContain('If it was not you, ignore it');
		expect(email.html).toContain(`href="${LINK.replaceAll('&', '&amp;')}"`);
	});

	it('cannot break out of the link with a quote', () => {
		const email = toSignInEmail({ to: 'lea@accounts.test', url: 'https://x.test/"><script>alert(1)</script>' });

		expect(email.html).not.toContain('<script>');
	});
});

describe('toDecisionEmail', () => {
	it('tells an approval, with the page of the plugin on the site', () => {
		const email = toDecisionEmail({ ...DECISION, decision: 'approve' });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('LM Tape Echo is live on Pedalboards');
		expect(email.html).toContain('>LM Tape Echo is live</h1>');
		expect(email.text).toContain('The owner approved your plugin LM Tape Echo: it is on the site now.');
		expect(email.text).toContain('See it on the site: https://pedalboards.issoufi.fr/plugin/lm-tape-echo');
		expect(email.text).not.toContain('plugin author');
	});

	it('tells the approval of changes, and a member that it made them an author', () => {
		const email = toDecisionEmail({
			...DECISION, decision: 'approve', isUpdate: true, becomesAuthor: true, pluginId: 'a b'
		});

		expect(email.subject).toBe('Your changes to LM Tape Echo are live');
		expect(email.html).toContain('>Your changes to LM Tape Echo are live</h1>');
		expect(email.text).toContain('The owner approved your changes to LM Tape Echo: it is on the site now.');
		expect(email.text).toContain('You are now a plugin author');
		expect(email.text).toContain('https://pedalboards.issoufi.fr/plugin/a%20b');
	});

	it.each([
		[false, 'your plugin LM Tape Echo'],
		[true, 'your update of LM Tape Echo']
	])('gives the note of a request for changes (update %s), with the proposal to fix', (isUpdate, proposal) => {
		const email = toDecisionEmail({
			...DECISION, decision: 'ask_changes', isUpdate, note: 'Keep the XY control.'
		});

		expect(email.subject).toBe(`Changes asked on ${proposal}`);
		expect(email.html).toContain(`>The owner asked for changes to ${proposal}</h1>`);
		expect(email.text).toContain(`The owner asked for changes to ${proposal}\n`);
		expect(email.text).toContain('> Keep the XY control.');
		expect(email.text).toContain('Open your proposal: https://admin.pedalboards.issoufi.fr/my-plugins/proposals/proposal-1');
	});

	it.each([
		[false, 'Your plugin LM Tape Echo was not accepted', 'The owner did not accept your plugin LM Tape Echo'],
		[true, 'Your changes to LM Tape Echo were not accepted', 'The owner did not accept your changes to LM Tape Echo']
	])('gives the note of a refusal (update %s), with the plugins of the author', (isUpdate, subject, heading) => {
		const email = toDecisionEmail({
			...DECISION, decision: 'reject', isUpdate, note: 'Same as RingMod by MDA.'
		});

		expect(email.subject).toBe(subject);
		expect(email.html).toContain(`>${heading}</h1>`);
		expect(email.text).toContain('> Same as RingMod by MDA.');
		expect(email.text).toContain('Open your plugins: https://admin.pedalboards.issoufi.fr/my-plugins');
	});

	it('leaves out the button without the origin of its page', () => {
		const email = toDecisionEmail({
			...DECISION, decision: 'ask_changes', note: 'x', adminOrigin: undefined
		});

		expect(email.text).not.toContain('Open your proposal');
		expect(email.html).not.toContain('<a ');
	});

	it.each(['publish', undefined])('writes nothing for the decision %j', (decision) => {
		expect(toDecisionEmail({ ...DECISION, decision })).toBeNull();
	});
});

describe('toAuthorRoleEmail', () => {
	it('tells the new role, with the plugins of the member', () => {
		const email = toAuthorRoleEmail({ to: 'tom@accounts.test', adminOrigin: ADMIN });

		expect(email.subject).toBe('You can now propose plugins on Pedalboards');
		expect(email.text).toContain('Open your plugins: https://admin.pedalboards.issoufi.fr/my-plugins');
	});
});

describe('toSuspensionEmail', () => {
	const REASON = 'Spam in <every> board.\nAgain and again.';

	it('tells that the account is suspended, quotes the reason, and gives the address to contest it', () => {
		const email = toSuspensionEmail({ to: 'lea@accounts.test', reason: REASON });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('Your Pedalboards account is suspended');
		expect(email.text).toContain('Your account is suspended');
		expect(email.text).toContain('you are signed out and cannot sign in');
		expect(email.text).toContain('your public pedalboards no longer show to anyone');
		expect(email.text).toContain('To contest it, write to contact@issoufi.fr.');
		expect(email.text).toContain('> Spam in <every> board.\n> Again and again.');
		expect(email.html).toContain('Spam in &lt;every&gt; board.<br>Again and again.');
	});

	it('has no button, as a suspended member cannot sign in', () => {
		const email = toSuspensionEmail({ to: 'lea@accounts.test', reason: 'Spam.' });

		expect(email.html).not.toContain('<a ');
	});
});

describe('toRestorationEmail', () => {
	it('tells that the account is active again, with a button to sign in', () => {
		const email = toRestorationEmail({ to: 'lea@accounts.test', siteOrigin: SITE });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('Your Pedalboards account is active again');
		expect(email.text).toContain('you can sign in again');
		expect(email.text).toContain('Sign in: https://pedalboards.issoufi.fr/signin');
		expect(email.html).toContain('href="https://pedalboards.issoufi.fr/signin"');
	});

	it('leaves the button out without the origin of the site', () => {
		const email = toRestorationEmail({ to: 'lea@accounts.test' });

		expect(email.html).not.toContain('<a ');
	});
});

describe('toBoardHiddenEmail', () => {
	const REASON = 'Its name insults <another> member.\nPlease rename it.';

	it('tells that the board is hidden, quotes the reason, and gives the address to appeal', () => {
		const email = toBoardHiddenEmail({ to: 'lea@accounts.test', boardName: 'Funky wah rig', reason: REASON, siteOrigin: SITE });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('Your pedalboard Funky wah rig is hidden');
		expect(email.text).toContain('The owner hid Funky wah rig');
		expect(email.text).toContain('its link answers that the page is not found');
		expect(email.text).toContain('To appeal, write to contact@issoufi.fr.');
		expect(email.text).toContain('> Its name insults <another> member.\n> Please rename it.');
		expect(email.text).toContain('Open your pedalboards: https://pedalboards.issoufi.fr/me/boards');
		expect(email.html).toContain('Its name insults &lt;another&gt; member.<br>Please rename it.');
	});

	it('escapes the name of the board, and leaves the button out without the origin of the site', () => {
		const email = toBoardHiddenEmail({ to: 'lea@accounts.test', boardName: '<b>Rig</b>', reason: 'Spam.' });

		expect(email.html).toContain('The owner hid &lt;b&gt;Rig&lt;/b&gt;');
		expect(email.html).not.toContain('<a ');
	});
});

describe('toBoardShownEmail', () => {
	it('tells that the board is public again, with its link', () => {
		const email = toBoardShownEmail({ to: 'lea@accounts.test', boardName: 'Funky wah rig', slug: 'k7mq2x9pa4re', siteOrigin: SITE });

		expect(email.subject).toBe('Your pedalboard Funky wah rig is public again');
		expect(email.text).toContain('Funky wah rig is public again');
		expect(email.text).toContain('See it on the site: https://pedalboards.issoufi.fr/b/k7mq2x9pa4re');
	});

	it('leaves the button out without the origin of the site', () => {
		const email = toBoardShownEmail({ to: 'lea@accounts.test', boardName: 'Rig', slug: 'k7mq2x9pa4re' });

		expect(email.html).not.toContain('<a ');
	});
});

describe('toAccountDeletedEmail', () => {
	it('tells what is erased and what stays, without a button', () => {
		const email = toAccountDeletedEmail({ to: 'tom@accounts.test' });

		expect(email.subject).toBe('Your Pedalboards account is deleted');
		expect(email.text).toContain('credited to a former member');
		expect(email.text).toContain('because the Pedalboards account of this address was deleted.');
		expect(email.html).not.toContain('<a ');
	});
});

describe('createNotifier', () => {
	const EMAIL = toAuthorRoleEmail({ to: 'tom@accounts.test', adminOrigin: ADMIN });

	it('sends the email', async () => {
		const sendEmail = vi.fn(async () => {});

		await expect(createNotifier({ sendEmail })(EMAIL)).resolves.toBe(true);
		expect(sendEmail).toHaveBeenCalledWith(EMAIL);
	});

	it('logs a failure without the address, and never rejects', async () => {
		const log = vi.fn();
		const sendEmail = async () => { throw new EmailError('Resend refused the email with status 422'); };

		await expect(createNotifier({ sendEmail, log })(EMAIL)).resolves.toBe(false);
		expect(log).toHaveBeenCalledWith(
			'The email "You can now propose plugins on Pedalboards" could not be sent: Resend refused the email with status 422'
		);
		expect(log.mock.calls[0][0]).not.toContain('tom@accounts.test');
	});

	it.each([
		['no sender', undefined, EMAIL],
		['no email', vi.fn(), null],
		['no address', vi.fn(), { ...EMAIL, to: '' }]
	])('sends nothing with %s', async (title, sendEmail, email) => {
		await expect(createNotifier({ sendEmail })(email)).resolves.toBe(false);
		if (sendEmail) {
			expect(sendEmail).not.toHaveBeenCalled();
		}
	});

	it('works without parameters', async () => {
		await expect(createNotifier()(EMAIL)).resolves.toBe(false);
	});
});

describe('createResendSender', () => {
	const EMAIL = toSignInEmail({ to: 'lea@accounts.test', url: LINK });
	const FROM = 'Pedalboards <no-reply@pedalboards.issoufi.fr>';

	it('posts the email to Resend with its key', async () => {
		const fetcher = vi.fn(async () => Response.json({ id: 'email-id' }));

		await createResendSender({ apiKey: 're_test', from: FROM, fetcher })(EMAIL);

		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe(RESEND_API_URL);
		expect(init.method).toBe('POST');
		expect(init.headers.Authorization).toBe('Bearer re_test');
		expect(JSON.parse(init.body)).toEqual({
			from: FROM, to: ['lea@accounts.test'], subject: EMAIL.subject, text: EMAIL.text, html: EMAIL.html
		});
	});

	it.each([400, 422, 500])('raises an EmailError when Resend answers %i', async status => {
		const fetcher = async () => new Response('{}', { status });

		await expect(createResendSender({ apiKey: 're_test', from: FROM, fetcher })(EMAIL)).rejects.toBeInstanceOf(EmailError);
	});

	it('lets the error of the network through', async () => {
		const fetcher = async () => { throw new TypeError('network down'); };

		await expect(createResendSender({ apiKey: 're_test', from: FROM, fetcher })(EMAIL)).rejects.toThrow('network down');
	});
});
