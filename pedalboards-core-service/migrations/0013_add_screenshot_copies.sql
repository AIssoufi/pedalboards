-- The resized copies of an image that the owner uploads in the admin (#373, decision 0021): a JSON
-- list of `{ url, width }`, narrowest first, which the API gives in `screenshotCopies`. Every plugin
-- starts without stored copies: the seed screenshots take theirs from data/screenshot-copies.json.
ALTER TABLE plugins ADD COLUMN screenshotCopies TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(screenshotCopies));
