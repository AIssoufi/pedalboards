// Tests of the pure helpers of src/db/review.js; src/routes/review.test.js runs its queries.
import { describe, expect, it } from 'vitest';

import { DECISION_OUTCOMES, toDecisionConflict } from './review.js';

describe('toDecisionConflict', () => {
	it.each([
		['D1_ERROR: NOT NULL constraint failed: admin_log.action: SQLITE_CONSTRAINT', DECISION_OUTCOMES.submissionChanged],
		['D1_ERROR: NOT NULL constraint failed: submissions.kind: SQLITE_CONSTRAINT', DECISION_OUTCOMES.pluginGone],
		['D1_ERROR: UNIQUE constraint failed: plugins.id: SQLITE_CONSTRAINT', DECISION_OUTCOMES.pluginTaken]
	])('reads %s', (message, outcome) => {
		expect(toDecisionConflict(new Error(message))).toBe(outcome);
	});

	it.each([
		[new Error('D1_ERROR: no such table: plugins')],
		[new Error('NOT NULL constraint failed: users.name')],
		[null],
		[undefined],
		['UNIQUE constraint failed: plugins.id']
	])('gives no conflict for %j', (error) => {
		expect(toDecisionConflict(error)).toBeNull();
	});
});
