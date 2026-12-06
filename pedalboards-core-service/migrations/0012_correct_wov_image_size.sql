-- The screenshot of wov is 393 x 369 pixels, not the 400 x 368 that the first seed stored.
-- A database seeded since then already holds these values, and a size that the owner set in the
-- admin is not the one of the first seed: this update leaves both as they are.
UPDATE plugins SET imageWidth = 393, imageHeight = 369
WHERE id = 'wov' AND imageWidth = 400 AND imageHeight = 368;
