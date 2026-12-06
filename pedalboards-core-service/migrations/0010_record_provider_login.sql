-- The name of each GitHub or Google account at its provider (#326): the GitHub login or the Google
-- address, which the account settings show as "Connected as @login" or "Connected as <address>".
-- src/auth.js writes it when the account is linked and at each sign-in with it, so that a renamed
-- login follows. An account linked before this column has none until its next sign-in. It goes with
-- the row when the member disconnects the method or deletes the account.
ALTER TABLE accounts ADD COLUMN providerLogin TEXT;
