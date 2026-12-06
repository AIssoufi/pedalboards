import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MAX_KEPT_SUBMISSIONS, MESSAGES, SUBMISSION_STATUSES } from '../constants.js';
import { ConflictError, DatabaseError, LimitReachedError } from '../errors.js';
import { insertPlugin } from './plugin-writes.js';
import {
	createSubmission,
	deleteSubmission,
	findCreditedPlugin,
	findSubmission,
	listMemberPlugins,
	listSubmissionImageKeys,
	listSubmissions,
	resendSubmission
} from './submissions.js';

const { DB: db } = env;

// The tests share the local D1, so each one cleans up after itself
const USER_ID = 'submissions-member';
const OTHER_USER_ID = 'submissions-other-member';
const CREATED_AT = '2026-12-01T10:00:00.000Z';

const PLUGIN_ID = 'submissions-tape-echo';
const OWNER_PLUGIN_ID = 'submissions-owner-gate';
const FIELDS = { name: 'Submissions Tape Echo', brand: 'LM Audio', categories: ['Delay'] };

/** A database whose queries all fail */
const failingDb = {
	prepare: () => ({
		bind: () => {
			const fail = async () => { throw new Error('D1 down'); };
			return { all: fail, first: fail, run: fail };
		}
	})
};

/**
 * Gives a date of the tests, some minutes after the creation of the accounts.
 *
 * @param {number} minutes - Minutes after CREATED_AT.
 * @returns {Date} The date.
 */
const minutesLater = minutes => new Date(Date.parse(CREATED_AT) + minutes * 60 * 1000);

/**
 * Builds a proposal of a new plugin.
 *
 * @param {Object} [params]
 * @param {string} [params.pluginId] - Id of its plugin.
 * @param {string | null} [params.imageKey] - Key of its picture.
 * @returns {Object} The proposal, as createSubmission takes it.
 */
const toNewSubmission = ({ pluginId = PLUGIN_ID, imageKey = null } = {}) => ({
	id: crypto.randomUUID(), kind: 'new', pluginId, fields: FIELDS, imageKey
});

/**
 * Sets the status of a proposal, as the decision of the owner will (#298).
 *
 * @param {Object} params
 * @param {string} params.id - Id of the proposal.
 * @param {string} params.status - Its new status.
 * @param {string | null} [params.note] - Note of the owner.
 * @param {string} [params.decidedAt] - Date of the decision.
 * @returns {Promise<void>} Resolves once it is set.
 */
const decide = async ({ id, status, note = null, decidedAt = minutesLater(30).toISOString() }) => {
	await db.prepare('UPDATE submissions SET status = ?, note = ?, decidedAt = ? WHERE id = ?')
		.bind(status, note, decidedAt, id)
		.run();
};

beforeEach(async () => {
	await db.batch([USER_ID, OTHER_USER_ID].map(id => db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
		VALUES (?, 'Léa', ?, 1, ?, ?)`).bind(id, `${id}@db-submissions.test`, CREATED_AT, CREATED_AT)));
});

afterEach(async () => {
	await db.batch([
		db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(USER_ID, OTHER_USER_ID),
		db.prepare('DELETE FROM plugins WHERE id IN (?, ?)').bind(PLUGIN_ID, OWNER_PLUGIN_ID)
	]);
});

describe('createSubmission', () => {
	it('sends a proposal for review', async () => {
		const submission = toNewSubmission({ imageKey: 'submissions/x' });

		const created = await createSubmission({ db, userId: USER_ID, submission, now: minutesLater(1) });

		expect(created).toEqual({
			id: submission.id,
			kind: 'new',
			pluginId: PLUGIN_ID,
			fields: FIELDS,
			hasImage: true,
			status: 'pending',
			note: null,
			createdAt: minutesLater(1).toISOString(),
			updatedAt: minutesLater(1).toISOString(),
			decidedAt: null
		});
		expect(await findSubmission({ db, userId: USER_ID, id: submission.id })).toEqual(created);
	});

	it('refuses a second open proposal of the same plugin, from any member', async () => {
		await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });

		const tries = [USER_ID, OTHER_USER_ID].map(userId => createSubmission({ db, userId, submission: toNewSubmission() }));

		for (const attempt of tries) {
			await expect(attempt).rejects.toThrow(ConflictError);
		}
		await expect(createSubmission({ db, userId: USER_ID, submission: toNewSubmission() }))
			.rejects.toMatchObject({ reply: MESSAGES.submissionOpen });
	});

	it.each([SUBMISSION_STATUSES.approved, SUBMISSION_STATUSES.rejected])(
		'takes a new proposal of a plugin once the former one is %s',
		async status => {
			const first = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
			await decide({ id: first.id, status });

			const second = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });

			expect(second.status).toBe('pending');
		}
	);

	it(`keeps ${MAX_KEPT_SUBMISSIONS} proposals that are not approved, and refuses one more`, async () => {
		const submissions = Array.from({ length: MAX_KEPT_SUBMISSIONS }, (_, index) => toNewSubmission({ pluginId: `${PLUGIN_ID}-${index}` }));
		for (const submission of submissions) {
			await createSubmission({ db, userId: USER_ID, submission });
		}
		await decide({ id: submissions[0].id, status: SUBMISSION_STATUSES.rejected });

		await expect(createSubmission({ db, userId: USER_ID, submission: toNewSubmission() })).rejects.toThrow(LimitReachedError);
		expect(await createSubmission({ db, userId: OTHER_USER_ID, submission: toNewSubmission() })).toBeTruthy();
	});

	it('counts no approved proposal in the limit', async () => {
		const submissions = Array.from({ length: MAX_KEPT_SUBMISSIONS }, (_, index) => toNewSubmission({ pluginId: `${PLUGIN_ID}-${index}` }));
		for (const submission of submissions) {
			await createSubmission({ db, userId: USER_ID, submission });
		}
		await decide({ id: submissions[0].id, status: SUBMISSION_STATUSES.approved });

		expect(await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() })).toBeTruthy();
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(createSubmission({ db: failingDb, userId: USER_ID, submission: toNewSubmission() })).rejects.toThrow(DatabaseError);
	});
});

describe('listSubmissions', () => {
	it('lists the proposals of the member that are not approved, the last sent first', async () => {
		const first = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission(), now: minutesLater(1) });
		const second = await createSubmission({
			db, userId: USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-2` }), now: minutesLater(2)
		});
		const approved = await createSubmission({
			db, userId: USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-3` }), now: minutesLater(3)
		});
		await decide({ id: approved.id, status: SUBMISSION_STATUSES.approved });
		await createSubmission({ db, userId: OTHER_USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-4` }) });

		const submissions = await listSubmissions({ db, userId: USER_ID });

		expect(submissions.map(({ id }) => id)).toEqual([second.id, first.id]);
	});

	it('gives an empty list to a member without proposals', async () => {
		expect(await listSubmissions({ db, userId: USER_ID })).toEqual([]);
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(listSubmissions({ db: failingDb, userId: USER_ID })).rejects.toThrow(DatabaseError);
	});
});

describe('findSubmission', () => {
	it('finds a proposal of the member only, whatever its status', async () => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
		await decide({ id, status: SUBMISSION_STATUSES.approved });

		expect((await findSubmission({ db, userId: USER_ID, id })).status).toBe('approved');
		expect(await findSubmission({ db, userId: OTHER_USER_ID, id })).toBeNull();
		expect(await findSubmission({ db, userId: USER_ID, id: 'unknown' })).toBeNull();
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(findSubmission({ db: failingDb, userId: USER_ID, id: 'x' })).rejects.toThrow(DatabaseError);
	});
});

describe('resendSubmission', () => {
	it('sends a proposal again with its new fields, keeping its picture and the note', async () => {
		const { id } = await createSubmission({
			db, userId: USER_ID, submission: toNewSubmission({ imageKey: 'submissions/a' }), now: minutesLater(1)
		});
		await decide({ id, status: SUBMISSION_STATUSES.changesRequested, note: 'Explain Wow.' });
		const fields = { ...FIELDS, description: 'Wow bends the pitch.' };

		const sent = await resendSubmission({
			db, userId: USER_ID, id, changes: { pluginId: PLUGIN_ID, fields, imageKey: null }, now: minutesLater(40)
		});

		expect(sent).toMatchObject({
			fields, hasImage: true, status: 'pending', note: 'Explain Wow.', updatedAt: minutesLater(40).toISOString()
		});
		expect(await listSubmissionImageKeys({ db, userId: USER_ID })).toEqual(['submissions/a']);
	});

	it('takes a new picture and a new id', async () => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });

		const sent = await resendSubmission({
			db, userId: USER_ID, id, changes: { pluginId: `${PLUGIN_ID}-renamed`, fields: FIELDS, imageKey: 'submissions/b' }
		});

		expect(sent).toMatchObject({ pluginId: `${PLUGIN_ID}-renamed`, hasImage: true });
	});

	it.each([SUBMISSION_STATUSES.approved, SUBMISSION_STATUSES.rejected])('leaves a proposal %s as it is', async status => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
		await decide({ id, status });

		const changes = { pluginId: PLUGIN_ID, fields: { name: 'Other' }, imageKey: null };

		expect(await resendSubmission({ db, userId: USER_ID, id, changes })).toBeNull();
		expect((await findSubmission({ db, userId: USER_ID, id })).fields).toEqual(FIELDS);
	});

	it('leaves the proposal of another member as it is', async () => {
		const { id } = await createSubmission({ db, userId: OTHER_USER_ID, submission: toNewSubmission() });

		const changes = { pluginId: PLUGIN_ID, fields: { name: 'Other' }, imageKey: null };

		expect(await resendSubmission({ db, userId: USER_ID, id, changes })).toBeNull();
	});

	it('refuses an id that another open proposal holds', async () => {
		await createSubmission({ db, userId: OTHER_USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-taken` }) });
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });

		const changes = { pluginId: `${PLUGIN_ID}-taken`, fields: FIELDS, imageKey: null };

		await expect(resendSubmission({ db, userId: USER_ID, id, changes })).rejects.toMatchObject({ reply: MESSAGES.submissionOpen });
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		const changes = { pluginId: PLUGIN_ID, fields: FIELDS, imageKey: null };

		await expect(resendSubmission({ db: failingDb, userId: USER_ID, id: 'x', changes })).rejects.toThrow(DatabaseError);
	});
});

describe('deleteSubmission', () => {
	it('deletes a proposal of the member, and gives the key of its picture', async () => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission({ imageKey: 'submissions/c' }) });

		expect(await deleteSubmission({ db, userId: USER_ID, id })).toEqual({ imageKey: 'submissions/c' });
		expect(await findSubmission({ db, userId: USER_ID, id })).toBeNull();
	});

	it('gives a null key for a proposal without picture', async () => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
		await decide({ id, status: SUBMISSION_STATUSES.rejected });

		expect(await deleteSubmission({ db, userId: USER_ID, id })).toEqual({ imageKey: null });
	});

	it('keeps an approved proposal and the proposal of another member', async () => {
		const approved = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
		await decide({ id: approved.id, status: SUBMISSION_STATUSES.approved });
		const other = await createSubmission({ db, userId: OTHER_USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-2` }) });

		expect(await deleteSubmission({ db, userId: USER_ID, id: approved.id })).toBeNull();
		expect(await deleteSubmission({ db, userId: USER_ID, id: other.id })).toBeNull();
		expect(await findSubmission({ db, userId: OTHER_USER_ID, id: other.id })).not.toBeNull();
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(deleteSubmission({ db: failingDb, userId: USER_ID, id: 'x' })).rejects.toThrow(DatabaseError);
	});
});

describe('listSubmissionImageKeys', () => {
	it('lists the keys of the pictures of the member alone', async () => {
		await createSubmission({ db, userId: USER_ID, submission: toNewSubmission({ imageKey: 'submissions/d' }) });
		await createSubmission({ db, userId: USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-2` }) });
		await createSubmission({
			db, userId: OTHER_USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-3`, imageKey: 'submissions/e' })
		});

		expect(await listSubmissionImageKeys({ db, userId: USER_ID })).toEqual(['submissions/d']);
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(listSubmissionImageKeys({ db: failingDb, userId: USER_ID })).rejects.toThrow(DatabaseError);
	});
});

describe('listMemberPlugins', () => {
	beforeEach(async () => {
		await insertPlugin({ db, plugin: { id: PLUGIN_ID, name: 'Tape Echo', author: {}, categories: [], controlPorts: [] } });
		await insertPlugin({ db, plugin: { id: OWNER_PLUGIN_ID, name: 'Gate', author: {}, categories: [], controlPorts: [] } });
		await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(USER_ID, PLUGIN_ID).run();
	});

	it('lists the plugins credited to the member, with the date of their approval, without the member', async () => {
		const { id } = await createSubmission({ db, userId: USER_ID, submission: toNewSubmission() });
		await decide({ id, status: SUBMISSION_STATUSES.approved, decidedAt: minutesLater(60).toISOString() });

		const plugins = await listMemberPlugins({ db, userId: USER_ID });

		expect(plugins).toHaveLength(1);
		expect(plugins[0]).toMatchObject({ _id: PLUGIN_ID, name: 'Tape Echo', liveSince: minutesLater(60).toISOString() });
		expect(plugins[0]).not.toHaveProperty('memberId');
	});

	it('gives no date to a plugin credited without a proposal, and nothing to another member', async () => {
		expect((await listMemberPlugins({ db, userId: USER_ID }))[0].liveSince).toBeNull();
		expect(await listMemberPlugins({ db, userId: OTHER_USER_ID })).toEqual([]);
	});

	it('credits the plugins of a deleted member to a former member, and drops their proposals', async () => {
		await createSubmission({ db, userId: USER_ID, submission: toNewSubmission({ pluginId: `${PLUGIN_ID}-2` }) });

		await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();

		expect(await findCreditedPlugin({ db, id: PLUGIN_ID })).toMatchObject({ memberId: null });
		expect(await db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE authorId = ?').bind(USER_ID).first('count')).toBe(0);
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(listMemberPlugins({ db: failingDb, userId: USER_ID })).rejects.toThrow(DatabaseError);
	});
});

describe('findCreditedPlugin', () => {
	beforeEach(async () => {
		await insertPlugin({ db, plugin: { id: PLUGIN_ID, name: 'Tape Echo', author: {}, categories: [], controlPorts: [] } });
	});

	it('gives the plugin and the member credited with it', async () => {
		await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(USER_ID, PLUGIN_ID).run();

		const { plugin, memberId } = await findCreditedPlugin({ db, id: PLUGIN_ID });

		expect(memberId).toBe(USER_ID);
		expect(plugin).toMatchObject({ _id: PLUGIN_ID, name: 'Tape Echo' });
		expect(plugin).not.toHaveProperty('memberId');
	});

	it('gives a null member for a plugin of the owner, and null for an unknown plugin', async () => {
		expect(await findCreditedPlugin({ db, id: PLUGIN_ID })).toMatchObject({ memberId: null });
		expect(await findCreditedPlugin({ db, id: 'unknown' })).toBeNull();
	});

	it('turns a failure of D1 into a DatabaseError', async () => {
		await expect(findCreditedPlugin({ db: failingDb, id: PLUGIN_ID })).rejects.toThrow(DatabaseError);
	});
});
