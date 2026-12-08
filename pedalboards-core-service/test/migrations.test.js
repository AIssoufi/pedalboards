import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import plugins from '../data/plugins.json';
import { toPluginId } from '../src/utils/plugin-id.js';

const { DB: db, TEST_MIGRATIONS: migrations } = env;

const WOV_SIZE_MIGRATION = '0012_correct_wov_image_size.sql';
const WOV_ID = 'wov';
const SCREENSHOT_COPIES_MIGRATION = '0013_add_screenshot_copies.sql';
const UNKNOWN_MIGRATION = '9999_unknown.sql';

// The size that the first seed stored for wov, which the deployed database still held
const FIRST_SEED_WOV_SIZE = { imageWidth: 400, imageHeight: 368 };

// A size that the owner could set in the admin, which the correction must keep
const OWNER_WOV_SIZE = { imageWidth: 800, imageHeight: 600 };

const SET_WOV_SIZE = 'UPDATE plugins SET imageWidth = ?, imageHeight = ? WHERE id = ?';

const SELECT_SIZES = 'SELECT id, imageWidth, imageHeight FROM plugins ORDER BY id';

/**
 * Runs the statements of a migration after the given statements, then reads every size and runs
 * the closing statements, in one D1 batch: a batch is a transaction, so the other test files never
 * see the rows in between.
 *
 * @param {Object} params
 * @param {string} params.migrationName - File name of the migration, such as `0012_name.sql`.
 * @param {D1PreparedStatement[]} [params.before] - Statements that set the rows up.
 * @param {D1PreparedStatement[]} [params.after] - Statements that put the rows back once read.
 * @returns {Promise<{ before: Object[], after: Object[] }>} The sizes before and after the migration.
 * @throws {Error} When no migration has that name.
 */
const runMigration = async ({ migrationName, before = [], after = [] }) => {
	const migration = migrations.find(({ name }) => name === migrationName);
	if (migration === undefined) {
		throw new Error(`No migration is named ${migrationName}`);
	}
	const migrationQueries = migration.queries.map(query => db.prepare(query));
	const results = await db.batch([
		...before,
		db.prepare(SELECT_SIZES),
		...migrationQueries,
		db.prepare(SELECT_SIZES),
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
