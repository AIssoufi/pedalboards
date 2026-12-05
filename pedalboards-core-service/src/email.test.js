import { describe, expect, it, vi } from 'vitest';

import { RESEND_API_URL } from './constants.js';
import { createResendSender, EmailError, escapeHtml, toSignInEmail } from './email.js';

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

describe('toSignInEmail', () => {
	it('writes the link in both versions, and says how long it works', () => {
		const email = toSignInEmail({ to: 'lea@accounts.test', url: LINK });

		expect(email.to).toBe('lea@accounts.test');
		expect(email.subject).toBe('Your sign-in link for Pedalboards');
		expect(email.text).toContain(LINK);
		expect(email.text).toContain('It works once, for 15 minutes');
		expect(email.html).toContain(`href="${LINK.replaceAll('&', '&amp;')}"`);
	});

	it('cannot break out of the link with a quote', () => {
		const email = toSignInEmail({ to: 'lea@accounts.test', url: 'https://x.test/"><script>alert(1)</script>' });

		expect(email.html).not.toContain('<script>');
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
