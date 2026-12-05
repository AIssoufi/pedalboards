import { describe, expect, it, vi } from 'vitest';

import { toAuthSettings, toSignInLinkSender } from './worker-app.js';

const ENV = {
	PUBLIC_ORIGIN: 'https://pedalboards.issoufi.fr',
	ADMIN_ORIGIN: 'https://admin.pedalboards.issoufi.fr',
	COOKIE_DOMAIN: 'pedalboards.issoufi.fr',
	EMAIL_FROM: 'Pedalboards <no-reply@pedalboards.issoufi.fr>',
	BETTER_AUTH_SECRET: 'x'.repeat(40),
	GITHUB_CLIENT_ID: 'github-id',
	GITHUB_CLIENT_SECRET: 'github-secret',
	GOOGLE_CLIENT_ID: 'google-id',
	GOOGLE_CLIENT_SECRET: 'google-secret',
	RESEND_API_KEY: 're_test',
	TURNSTILE_SECRET_KEY: 'turnstile-secret'
};

describe('toSignInLinkSender', () => {
	it('sends the link through Resend', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'email-id' }));

		await toSignInLinkSender(ENV)({ email: 'lea@accounts.test', url: 'https://pedalboards.issoufi.fr/api/auth/x' });

		const [, init] = fetchSpy.mock.calls[0];
		expect(JSON.parse(init.body)).toMatchObject({ from: ENV.EMAIL_FROM, to: ['lea@accounts.test'] });
	});

	it.each(['RESEND_API_KEY', 'TURNSTILE_SECRET_KEY', 'EMAIL_FROM'])('sends no link without %s', name => {
		expect(toSignInLinkSender({ ...ENV, [name]: '' })).toBeUndefined();
	});
});

describe('toAuthSettings', () => {
	it('reads the settings from the variables and the secrets', () => {
		const settings = toAuthSettings(ENV);

		expect(settings).toMatchObject({
			secret: ENV.BETTER_AUTH_SECRET,
			siteOrigin: ENV.PUBLIC_ORIGIN,
			adminOrigin: ENV.ADMIN_ORIGIN,
			cookieDomain: ENV.COOKIE_DOMAIN,
			github: { clientId: 'github-id', clientSecret: 'github-secret' },
			google: { clientId: 'google-id', clientSecret: 'google-secret' },
			turnstileSecret: 'turnstile-secret'
		});
		expect(typeof settings.sendSignInLink).toBe('function');
	});

	it('leaves the secrets empty when the owner has not set them', () => {
		const settings = toAuthSettings({ PUBLIC_ORIGIN: ENV.PUBLIC_ORIGIN });

		expect(settings.secret).toBeUndefined();
		expect(settings.sendSignInLink).toBeUndefined();
	});
});
