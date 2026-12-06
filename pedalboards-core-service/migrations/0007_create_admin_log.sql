-- The log of the owner (decision 0017, #298): each decision on a proposal and each change of the
-- role or the status of a member, kept in the order they happen. Dates are ISO texts, as in the
-- other tables of the accounts.
--
-- A row holds no free text, so no note of the owner: the note stays on its proposal, which goes
-- with the account of its author. Deleting an account forgets the member in the log (ON DELETE SET
-- NULL), and the row keeps what happened and when.
CREATE TABLE admin_log (
	id TEXT PRIMARY KEY NOT NULL,
	createdAt DATE NOT NULL,
	-- Who decided: the owner
	actorId TEXT REFERENCES users (id) ON DELETE SET NULL,
	action TEXT NOT NULL CHECK (action IN (
		'approve', 'ask_changes', 'reject', 'make_author', 'remove_author', 'suspend', 'restore'
	)),
	-- The member whom it concerns: the author of the proposal, or the member changed
	memberId TEXT REFERENCES users (id) ON DELETE SET NULL,
	submissionId TEXT REFERENCES submissions (id) ON DELETE SET NULL,
	-- The plugin of a decision, which outlives its proposal
	pluginId TEXT
);

CREATE INDEX admin_log_by_date ON admin_log (createdAt);

CREATE INDEX admin_log_by_member ON admin_log (memberId);

-- Append-only: no row leaves the log
CREATE TRIGGER admin_log_keeps_rows BEFORE DELETE ON admin_log
BEGIN
	SELECT RAISE(ABORT, 'the admin log is append-only');
END;

-- Append-only: a row changes only when the foreign keys forget a deleted member or proposal
CREATE TRIGGER admin_log_keeps_values BEFORE UPDATE ON admin_log
WHEN NEW.id IS NOT OLD.id
	OR NEW.createdAt IS NOT OLD.createdAt
	OR NEW.action IS NOT OLD.action
	OR NEW.pluginId IS NOT OLD.pluginId
	OR (NEW.actorId IS NOT OLD.actorId AND NEW.actorId IS NOT NULL)
	OR (NEW.memberId IS NOT OLD.memberId AND NEW.memberId IS NOT NULL)
	OR (NEW.submissionId IS NOT OLD.submissionId AND NEW.submissionId IS NOT NULL)
BEGIN
	SELECT RAISE(ABORT, 'the admin log is append-only');
END;
