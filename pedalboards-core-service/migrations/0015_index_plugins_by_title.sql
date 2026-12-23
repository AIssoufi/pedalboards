-- The list pages are sorted by the title that the cards show, whatever the case, then by id: the
-- label, else the name, else a generic title. The expression is the one of PLUGIN_TITLE_SQL, in
-- src/constants.js: SQLite reads the index only for the same expression
DROP INDEX plugins_by_label;
CREATE INDEX plugins_by_title ON plugins (
	COALESCE(NULLIF(TRIM(label), ''), NULLIF(TRIM(name), ''), 'Unnamed plugin') COLLATE NOCASE, id
);
