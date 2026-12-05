-- Accounts of the members (decision 0017): the tables that Better Auth reads and writes, under the
-- names that src/auth.js gives them, with the role and the status of each member; and the sign-in
-- emails sent to each address, which src/db/sign-in-emails.js limits. Better Auth keeps the dates
-- as ISO texts and the booleans as 0 or 1.
CREATE TABLE users (
	id TEXT PRIMARY KEY NOT NULL,
	name TEXT NOT NULL,
	email TEXT NOT NULL UNIQUE,
	emailVerified INTEGER NOT NULL DEFAULT 0,
	image TEXT,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL,
	-- Given by the owner, or once by the command of the checklist for the owner: never by the member
	role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'author', 'owner')),
	status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended'))
);

CREATE TABLE sessions (
	id TEXT PRIMARY KEY NOT NULL,
	expiresAt DATE NOT NULL,
	token TEXT NOT NULL UNIQUE,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL,
	ipAddress TEXT,
	userAgent TEXT,
	userId TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX sessions_by_user ON sessions (userId);

-- The sign-in methods of each member: one row for GitHub, one for Google, one for the link by email
CREATE TABLE accounts (
	id TEXT PRIMARY KEY NOT NULL,
	accountId TEXT NOT NULL,
	providerId TEXT NOT NULL,
	userId TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	accessToken TEXT,
	refreshToken TEXT,
	idToken TEXT,
	accessTokenExpiresAt DATE,
	refreshTokenExpiresAt DATE,
	scope TEXT,
	password TEXT,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL,
	UNIQUE (providerId, accountId)
);

CREATE INDEX accounts_by_user ON accounts (userId);

-- The pending sign-in links and the states of the OAuth sign-ins
CREATE TABLE verifications (
	id TEXT PRIMARY KEY NOT NULL,
	identifier TEXT NOT NULL,
	value TEXT NOT NULL,
	expiresAt DATE NOT NULL,
	createdAt DATE NOT NULL,
	updatedAt DATE NOT NULL
);

CREATE INDEX verifications_by_identifier ON verifications (identifier);

-- The requests of each IP address and path, which the rate limits of Better Auth count
CREATE TABLE rate_limits (
	id TEXT PRIMARY KEY NOT NULL,
	key TEXT NOT NULL UNIQUE,
	count INTEGER NOT NULL,
	lastRequest INTEGER NOT NULL
);

-- The sign-in emails of the last hour, by the SHA-256 of the address, so that no one can make the
-- site email an address over and over, and the table keeps no address in clear
CREATE TABLE sign_in_emails (
	emailHash TEXT NOT NULL,
	sentAt INTEGER NOT NULL
);

CREATE INDEX sign_in_emails_by_hash ON sign_in_emails (emailHash, sentAt);
