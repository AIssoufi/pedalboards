-- The plugins that members propose, and the member credited with each plugin (decision 0017, #297).
-- Dates are ISO texts, as in the other tables of the accounts.

-- The member whose proposal put the plugin on the site. NULL for the plugins of the owner, and for
-- those of a member who deleted their account: the plugin stays, credited to "a former member".
ALTER TABLE plugins ADD COLUMN memberId TEXT REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX plugins_by_member ON plugins (memberId);

-- A proposal: a new plugin, or changes to a plugin of its author. `fields` holds the proposed
-- fields as a JSON object: all of them for a new plugin, only those that change for an update.
-- `imageKey` names the proposed picture in R2, outside the prefix of the public pictures, so that
-- nothing of a proposal reaches the site before the owner approves it. `note` is the owner's
-- answer, which a request for changes and a rejection need.
CREATE TABLE submissions (
	id TEXT PRIMARY KEY NOT NULL,
	authorId TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	kind TEXT NOT NULL CHECK (kind IN ('new', 'update')),
	pluginId TEXT NOT NULL,
	fields TEXT NOT NULL CHECK (json_valid(fields) AND json_type(fields) = 'object'),
	imageKey TEXT,
	status TEXT NOT NULL DEFAULT 'pending'
		CHECK (status IN ('pending', 'changes_requested', 'approved', 'rejected')),
	note TEXT,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL,
	decidedAt DATE
);

CREATE INDEX submissions_by_author ON submissions (authorId, updatedAt);

CREATE INDEX submissions_by_status ON submissions (status, updatedAt);

-- One open proposal per plugin at a time: the owner reviews one version of it
CREATE UNIQUE INDEX submissions_open_by_plugin ON submissions (pluginId)
	WHERE status IN ('pending', 'changes_requested');
