-- The owner hides a public pedalboard (#334, decision P8 of docs/design/accounts/README.md): it
-- answers 404 to everyone else until the owner shows it again. The board keeps its visibility, so
-- showing it again makes it public as it was, and its author reads the reason on My pedalboards.
-- The reason stays on the board, as the note of a decision stays on its proposal: the log holds no
-- free text.
ALTER TABLE boards ADD COLUMN hiddenAt DATE;

ALTER TABLE boards ADD COLUMN hiddenReason TEXT NOT NULL DEFAULT '';

-- The log takes the two new actions and the board that they concern. SQLite changes a CHECK only
-- by building the table again: its triggers go first, so that the copy deletes no row behind them,
-- then its rows move to the new table, which takes the name, the indexes and the triggers of the
-- old one (migrations/0007_create_admin_log.sql).
DROP TRIGGER admin_log_keeps_rows;

DROP TRIGGER admin_log_keeps_values;

CREATE TABLE admin_log_next (
	id TEXT PRIMARY KEY NOT NULL,
	createdAt DATE NOT NULL,
	-- Who decided: the owner
	actorId TEXT REFERENCES users (id) ON DELETE SET NULL,
	action TEXT NOT NULL CHECK (action IN (
		'approve', 'ask_changes', 'reject', 'make_author', 'remove_author', 'suspend', 'restore',
		'hide_board', 'show_board'
	)),
	-- The member whom it concerns: the author of the proposal or of the board, or the member changed
	memberId TEXT REFERENCES users (id) ON DELETE SET NULL,
	submissionId TEXT REFERENCES submissions (id) ON DELETE SET NULL,
	-- The plugin of a decision, which outlives its proposal
	pluginId TEXT,
	-- The pedalboard hidden or shown again
	boardId TEXT REFERENCES boards (id) ON DELETE SET NULL
);

INSERT INTO admin_log_next (id, createdAt, actorId, action, memberId, submissionId, pluginId)
	SELECT id, createdAt, actorId, action, memberId, submissionId, pluginId FROM admin_log ORDER BY rowid;

DROP TABLE admin_log;

ALTER TABLE admin_log_next RENAME TO admin_log;

CREATE INDEX admin_log_by_date ON admin_log (createdAt);

CREATE INDEX admin_log_by_member ON admin_log (memberId);

-- Append-only: no row leaves the log
CREATE TRIGGER admin_log_keeps_rows BEFORE DELETE ON admin_log
BEGIN
	SELECT RAISE(ABORT, 'the admin log is append-only');
END;

-- Append-only: a row changes only when the foreign keys forget a deleted member, proposal or board
CREATE TRIGGER admin_log_keeps_values BEFORE UPDATE ON admin_log
WHEN NEW.id IS NOT OLD.id
	OR NEW.createdAt IS NOT OLD.createdAt
	OR NEW.action IS NOT OLD.action
	OR NEW.pluginId IS NOT OLD.pluginId
	OR (NEW.actorId IS NOT OLD.actorId AND NEW.actorId IS NOT NULL)
	OR (NEW.memberId IS NOT OLD.memberId AND NEW.memberId IS NOT NULL)
	OR (NEW.submissionId IS NOT OLD.submissionId AND NEW.submissionId IS NOT NULL)
	OR (NEW.boardId IS NOT OLD.boardId AND NEW.boardId IS NOT NULL)
BEGIN
	SELECT RAISE(ABORT, 'the admin log is append-only');
END;
