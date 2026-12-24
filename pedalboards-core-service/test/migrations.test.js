import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

import pluginFacts from '../data/plugin-facts.json';
import plugins from '../data/plugins.json';
import { FACT_FIELDS } from '../scripts/constants.js';
import { toPluginId } from '../src/utils/plugin-id.js';

const { DB: db, TEST_MIGRATIONS: migrations } = env;

const WOV_SIZE_MIGRATION = '0012_correct_wov_image_size.sql';
const WOV_ID = 'wov';
const SCREENSHOT_COPIES_MIGRATION = '0013_add_screenshot_copies.sql';
const PLUGIN_FACTS_MIGRATION = '0014_add_plugin_facts.sql';
const ACCOUNT_PICTURES_MIGRATION = '0016_erase_account_pictures.sql';
const SEED_MIGRATION = '0002_seed_plugins.sql';
const UNKNOWN_MIGRATION = '9999_unknown.sql';

// The size that the first seed stored for wov, which the deployed database still held
const FIRST_SEED_WOV_SIZE = { imageWidth: 400, imageHeight: 368 };

// A size that the owner could set in the admin, which the correction must keep
const OWNER_WOV_SIZE = { imageWidth: 800, imageHeight: 600 };

const SET_WOV_SIZE = 'UPDATE plugins SET imageWidth = ?, imageHeight = ? WHERE id = ?';

const SELECT_SIZES = 'SELECT id, imageWidth, imageHeight FROM plugins ORDER BY id';
const SELECT_PLUGINS = 'SELECT * FROM plugins ORDER BY id';

/**
 * Finds the statements of a migration.
 *
 * @param {string} migrationName - File name of the migration, such as `0012_name.sql`.
 * @returns {string[]} Its statements, in order.
 * @throws {Error} When no migration has that name.
 */
const findQueries = migrationName => {
	const migration = migrations.find(({ name }) => name === migrationName);
	if (migration === undefined) {
		throw new Error(`No migration is named ${migrationName}`);
	}
	return migration.queries;
};

/**
 * Runs the statements of a migration after the given statements, reads some rows before and after
 * it, and runs the closing statements, in one D1 batch: a batch is a transaction, so the other test
 * files never see the rows in between.
 *
 * @param {Object} params
 * @param {string} params.migrationName - File name of the migration, such as `0012_name.sql`.
 * @param {string} [params.select] - Statement that reads the rows, the sizes of the plugins by default.
 * @param {D1PreparedStatement[]} [params.before] - Statements that set the rows up.
 * @param {D1PreparedStatement[]} [params.after] - Statements that put the rows back once read.
 * @returns {Promise<{ before: Object[], after: Object[] }>} The rows before and after the migration.
 * @throws {Error} When no migration has that name.
 */
const runMigration = async ({ migrationName, select = SELECT_SIZES, before = [], after = [] }) => {
	const migrationQueries = findQueries(migrationName).map(query => db.prepare(query));
	const results = await db.batch([
		...before,
		db.prepare(select),
		...migrationQueries,
		db.prepare(select),
		...after
	]);
	const firstReadIndex = before.length;
	const lastReadIndex = firstReadIndex + 1 + migrationQueries.length;
	return { before: results[firstReadIndex].results, after: results[lastReadIndex].results };
};

const findWov = rows => rows.find(({ id }) => id === WOV_ID);
const withoutWov = rows => rows.filter(({ id }) => id !== WOV_ID);

describe(WOV_SIZE_MIGRATION, () => {
	const wovPlugin = plugins.find(plugin => toPluginId(plugin.name) === WOV_ID);
	const wovSize = { imageWidth: wovPlugin.imageWidth, imageHeight: wovPlugin.imageHeight };

	it('gives wov the size of its screenshot on a database seeded with the first size', async () => {
		const setFirstSeedSize = db
			.prepare(SET_WOV_SIZE)
			.bind(FIRST_SEED_WOV_SIZE.imageWidth, FIRST_SEED_WOV_SIZE.imageHeight, WOV_ID);

		const { before, after } = await runMigration({ migrationName: WOV_SIZE_MIGRATION, before: [setFirstSeedSize] });

		expect(findWov(before)).toEqual({ id: WOV_ID, ...FIRST_SEED_WOV_SIZE });
		expect(findWov(after)).toEqual({ id: WOV_ID, ...wovSize });
		expect(withoutWov(after)).toEqual(withoutWov(before));
	});

	it('changes nothing on a database seeded since the correction', async () => {
		const { before, after } = await runMigration({ migrationName: WOV_SIZE_MIGRATION });

		expect(findWov(before)).toEqual({ id: WOV_ID, ...wovSize });
		expect(after).toEqual(before);
	});

	it('keeps a size that the owner set in the admin', async () => {
		const setOwnerSize = db
			.prepare(SET_WOV_SIZE)
			.bind(OWNER_WOV_SIZE.imageWidth, OWNER_WOV_SIZE.imageHeight, WOV_ID);
		const putSeedSizeBack = db.prepare(SET_WOV_SIZE).bind(wovSize.imageWidth, wovSize.imageHeight, WOV_ID);

		const { before, after } = await runMigration({
			migrationName: WOV_SIZE_MIGRATION, before: [setOwnerSize], after: [putSeedSizeBack]
		});

		expect(findWov(before)).toEqual({ id: WOV_ID, ...OWNER_WOV_SIZE });
		expect(after).toEqual(before);
	});

	it('refuses a migration name that does not exist', async () => {
		await expect(runMigration({ migrationName: UNKNOWN_MIGRATION })).rejects.toThrow(UNKNOWN_MIGRATION);
	});
});

describe(SCREENSHOT_COPIES_MIGRATION, () => {
	it('gives every seed plugin an empty list of stored copies', async () => {
		const { results } = await db.prepare(`SELECT DISTINCT screenshotCopies FROM plugins WHERE id IN (${plugins.map(() => '?').join(', ')})`)
			.bind(...plugins.map(plugin => toPluginId(plugin.name)))
			.run();

		expect(results).toEqual([{ screenshotCopies: '[]' }]);
	});

	it.each(['', 'copies', '[{'])('refuses stored copies of %j, which are not JSON', async (screenshotCopies) => {
		const insert = db.prepare('INSERT INTO plugins (id, name, screenshotCopies) VALUES (?, ?, ?)')
			.bind('migration-copies', 'Migration copies', screenshotCopies);

		await expect(insert.run()).rejects.toThrow(/CHECK constraint failed/);
	});
});

describe(PLUGIN_FACTS_MIGRATION, () => {
	const OWNER_PLUGIN_ID = 'owner-plugin';
	const CHANGED_ID = 'abgate';
	const OWNER_CHANGES = { description: "The owner's words", brand: 'Owner', pedalboardCount: 42 };

	// The database as it was before the migration
	const dropFactColumns = FACT_FIELDS.map(field => `ALTER TABLE plugins DROP COLUMN ${field}`);
	const setOwnerFields = 'UPDATE plugins SET description = ?, brand = ?, pedalboardCount = ? WHERE id = ?';
	const deletePlugin = 'DELETE FROM plugins WHERE id = ?';

	const seedIds = plugins.map(plugin => toPluginId(plugin.name));
	const noFacts = Object.fromEntries(FACT_FIELDS.map(field => [field, null]));

	/** Splits a row into its published facts and the rest of its columns */
	const splitFacts = row => {
		const entries = Object.entries(row);
		const isFact = ([column]) => FACT_FIELDS.includes(column);
		return {
			facts: Object.fromEntries(entries.filter(isFact)),
			others: Object.fromEntries(entries.filter(entry => !isFact(entry)))
		};
	};

	/** Gives the row of an id its facts as data/plugin-facts.json writes them, `systems` as JSON */
	const toStoredFacts = id => {
		const plugin = pluginFacts.find(({ name }) => toPluginId(name) === id);
		const facts = Object.fromEntries(FACT_FIELDS.map(field => [field, plugin[field]]));
		return { ...facts, systems: facts.systems && JSON.stringify(facts.systems) };
	};

	it('gives each seed plugin the values of data/plugin-facts.json and changes no other column', async () => {
		const { before, after } = await runMigration({
			migrationName: PLUGIN_FACTS_MIGRATION,
			select: SELECT_PLUGINS,
			before: dropFactColumns.map(query => db.prepare(query))
		});

		expect(before[0]).not.toHaveProperty('officialUrl');
		expect(after.map(row => splitFacts(row).others)).toEqual(before);
		const seedRows = after.filter(({ id }) => seedIds.includes(id));
		expect(seedRows).toHaveLength(plugins.length);
		seedRows.forEach(row => expect(splitFacts(row).facts, row.id).toEqual(toStoredFacts(row.id)));
	});

	it('keeps what the owner changed, brings no deleted plugin back and leaves the facts of an added one empty', async () => {
		const seedPlugin = plugins.find(plugin => toPluginId(plugin.name) === CHANGED_ID);
		const concernsWov = query => query.includes(`'${WOV_ID}'`);
		const { before, after } = await runMigration({
			migrationName: PLUGIN_FACTS_MIGRATION,
			select: SELECT_PLUGINS,
			before: [
				...dropFactColumns.map(query => db.prepare(query)),
				db.prepare(setOwnerFields).bind(...Object.values(OWNER_CHANGES), CHANGED_ID),
				db.prepare(deletePlugin).bind(WOV_ID),
				db.prepare('INSERT INTO plugins (id, name) VALUES (?, ?)').bind(OWNER_PLUGIN_ID, 'Owner plugin')
			],
			after: [
				db.prepare(setOwnerFields)
					.bind(seedPlugin.description, seedPlugin.brand, seedPlugin.pedalboardCount, CHANGED_ID),
				db.prepare(deletePlugin).bind(OWNER_PLUGIN_ID),
				...[SEED_MIGRATION, PLUGIN_FACTS_MIGRATION]
					.flatMap(findQueries)
					.filter(concernsWov)
					.map(query => db.prepare(query))
			]
		});
		const findRow = id => after.find(row => row.id === id);

		expect(after.map(row => splitFacts(row).others)).toEqual(before);
		expect(findRow(CHANGED_ID)).toMatchObject({ ...OWNER_CHANGES, ...toStoredFacts(CHANGED_ID) });
		expect(findRow(WOV_ID)).toBeUndefined();
		expect(splitFacts(findRow(OWNER_PLUGIN_ID)).facts).toEqual(noFacts);
	});

	it.each([
		['systems', '[{'],
		['systems', ''],
		['price', '12 EUR'],
		['price', '']
	])('refuses a %s of %j', async (column, value) => {
		const insert = db.prepare(`INSERT INTO plugins (id, name, ${column}) VALUES (?, ?, ?)`)
			.bind('migration-facts', 'Migration facts', value);

		await expect(insert.run()).rejects.toThrow(/CHECK constraint failed/);
	});
});

describe(ACCOUNT_PICTURES_MIGRATION, () => {
	const PICTURE = 'https://avatars.githubusercontent.com/u/4242';
	const ID_TOKEN = 'header.profile-with-the-picture.signature';
	const CREATED_AT = '2026-12-05T10:00:00.000Z';
	const PICTURED_ID = 'migration-pictured';
	const PLAIN_ID = 'migration-plain';
	const SELECT_USERS = `SELECT * FROM users WHERE id IN ('${PICTURED_ID}', '${PLAIN_ID}') ORDER BY id`;
	const SELECT_ACCOUNTS = `SELECT * FROM accounts WHERE userId IN ('${PICTURED_ID}', '${PLAIN_ID}') ORDER BY id`;

	/** Builds the statement that stores a user, with the picture of their account */
	const insertUser = ({ id, image }) => db.prepare(`INSERT INTO users (id, name, email, emailVerified, image, role, createdAt, updatedAt)
		VALUES (?, 'Léa', ?, 1, ?, 'author', ?, ?)`).bind(id, `${id}@accounts.test`, image, CREATED_AT, CREATED_AT);

	/** Builds the statement that stores the Google account of a user, with its ID token */
	const insertAccount = ({ userId, idToken }) => db.prepare(`INSERT INTO accounts (id, accountId, providerId, userId, accessToken,
		idToken, scope, providerLogin, createdAt, updatedAt) VALUES (?, ?, 'google', ?, 'encrypted', ?, 'openid', 'lea', ?, ?)`)
		.bind(`method-of-${userId}`, `google-${userId}`, userId, idToken, CREATED_AT, CREATED_AT);

	// The database as it was before the migration, with one account that has a picture and one without
	const setUp = [
		...findQueries(ACCOUNT_PICTURES_MIGRATION)
			.map(query => query.match(/CREATE TRIGGER (\w+)/)?.[1])
			.filter(Boolean)
			.map(trigger => db.prepare(`DROP TRIGGER ${trigger}`)),
		insertUser({ id: PICTURED_ID, image: PICTURE }),
		insertUser({ id: PLAIN_ID, image: null }),
		insertAccount({ userId: PICTURED_ID, idToken: ID_TOKEN }),
		insertAccount({ userId: PLAIN_ID, idToken: null })
	];
	const deleteUsers = () => db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(PICTURED_ID, PLAIN_ID);

	afterEach(async () => {
		await deleteUsers().run();
	});

	it('empties the picture of each user and changes nothing else', async () => {
		const { before, after } = await runMigration({
			migrationName: ACCOUNT_PICTURES_MIGRATION, select: SELECT_USERS, before: setUp, after: [deleteUsers()]
		});

		expect(before.map(({ image }) => image)).toEqual([PICTURE, null]);
		expect(after).toEqual(before.map(user => ({ ...user, image: null })));
	});

	it('empties the ID token of each sign-in method and changes nothing else', async () => {
		const { before, after } = await runMigration({
			migrationName: ACCOUNT_PICTURES_MIGRATION, select: SELECT_ACCOUNTS, before: setUp, after: [deleteUsers()]
		});

		expect(before.map(({ idToken }) => idToken)).toEqual([ID_TOKEN, null]);
		expect(after).toEqual(before.map(account => ({ ...account, idToken: null })));
	});

	// The Worker deployed before the migration still writes both columns until the new one replaces it
	it('empties the picture and the ID token that a sign-in stores after it', async () => {
		await db.batch([
			insertUser({ id: PICTURED_ID, image: PICTURE }), insertAccount({ userId: PICTURED_ID, idToken: ID_TOKEN })
		]);

		expect(await db.prepare(SELECT_USERS).first()).toMatchObject({ id: PICTURED_ID, name: 'Léa', image: null });
		expect(await db.prepare(SELECT_ACCOUNTS).first()).toMatchObject({ accessToken: 'encrypted', idToken: null });
	});

	it('empties the picture and the ID token that a later sign-in writes again, and keeps its other changes', async () => {
		await db.batch([
			insertUser({ id: PICTURED_ID, image: null }), insertAccount({ userId: PICTURED_ID, idToken: null })
		]);

		await db.batch([
			db.prepare("UPDATE users SET name = 'Léa M.', image = ? WHERE id = ?").bind(PICTURE, PICTURED_ID),
			db.prepare("UPDATE accounts SET accessToken = 'renewed', idToken = ? WHERE userId = ?").bind(ID_TOKEN, PICTURED_ID)
		]);

		expect(await db.prepare(SELECT_USERS).first()).toMatchObject({ name: 'Léa M.', image: null });
		expect(await db.prepare(SELECT_ACCOUNTS).first()).toMatchObject({ accessToken: 'renewed', idToken: null });
	});
});
