-- How each session was opened (#332, decision P6 of docs/design/accounts/README.md): `github`,
-- `google` or `email` for the link of a sign-in email, which src/auth.js writes as Better Auth
-- opens it. When disconnecting a sign-in method needs a recent session, the account settings start
-- the same sign-in again. A session opened before this column, or in another way, has none.
ALTER TABLE sessions ADD COLUMN signInMethod TEXT CHECK (signInMethod IN ('github', 'google', 'email'));
