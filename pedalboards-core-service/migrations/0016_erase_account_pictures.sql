-- The accounts keep no picture of the GitHub or Google account of the member, which no screen shows
-- (#460). Its address was in two places: the image of the user, and the ID token of Google, a signed
-- text that holds the profile and that nothing reads once the member is signed in.
--
-- The Worker stores neither any more, but this migration runs before the Worker is deployed: the
-- triggers empty both columns whatever writes them, so a sign-in between the two leaves no picture.

CREATE TRIGGER users_store_no_image AFTER INSERT ON users
WHEN NEW.image IS NOT NULL
BEGIN
	UPDATE users SET image = NULL WHERE id = NEW.id;
END;

CREATE TRIGGER users_take_no_image AFTER UPDATE OF image ON users
WHEN NEW.image IS NOT NULL
BEGIN
	UPDATE users SET image = NULL WHERE id = NEW.id;
END;

CREATE TRIGGER accounts_store_no_id_token AFTER INSERT ON accounts
WHEN NEW.idToken IS NOT NULL
BEGIN
	UPDATE accounts SET idToken = NULL WHERE id = NEW.id;
END;

CREATE TRIGGER accounts_take_no_id_token AFTER UPDATE OF idToken ON accounts
WHEN NEW.idToken IS NOT NULL
BEGIN
	UPDATE accounts SET idToken = NULL WHERE id = NEW.id;
END;

UPDATE users SET image = NULL WHERE image IS NOT NULL;

UPDATE accounts SET idToken = NULL WHERE idToken IS NOT NULL;
