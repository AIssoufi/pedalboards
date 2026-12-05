-- The pedalboards and the favourites of the members (decision 0017), which go with their account.
-- Dates are ISO texts, as Better Auth keeps them in the other tables.

-- A pedalboard: its name, its chain as a JSON list of `{ "id", "isOn" }` in order, and whether its
-- page is public. The slug of that page is random, so that it reveals neither the name nor the
-- number of boards, and it never changes: a board made private again keeps the same link.
CREATE TABLE boards (
	id TEXT PRIMARY KEY NOT NULL,
	userId TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	name TEXT NOT NULL,
	pedals TEXT NOT NULL CHECK (json_valid(pedals) AND json_type(pedals) = 'array'),
	description TEXT NOT NULL DEFAULT '',
	isPublic INTEGER NOT NULL DEFAULT 0 CHECK (isPublic IN (0, 1)),
	slug TEXT NOT NULL UNIQUE,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL
);

CREATE INDEX boards_by_user ON boards (userId, updatedAt);

-- A favourite plugin of a member, once
CREATE TABLE favourites (
	userId TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	pluginId TEXT NOT NULL,
	createdAt DATE NOT NULL,
	PRIMARY KEY (userId, pluginId)
);
