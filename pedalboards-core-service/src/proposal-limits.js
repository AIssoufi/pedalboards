// Limits of the plugins that members propose (#297). The form of the admin panel imports this file
// too, to name the field that breaks one before it sends anything (#488): it is their only home, and
// it imports nothing, so that the panel takes the limits alone.

/** Longest text of a proposed plugin, in characters as countCharacters counts them, by field */
export const MAX_PROPOSED_TEXT_LENGTHS = Object.freeze({
	name: 60,
	label: 40,
	brand: 40,
	version: 30,
	uri: 300,
	description: 2000,
	officialUrl: 300,
	licence: 80,
	package: 60,
	authorName: 60,
	authorAvatarUrl: 300,
	category: 30,
	controlName: 40
});

/** Most categories of a proposed plugin */
export const MAX_PROPOSED_CATEGORIES = 8;

/** Most controls of a proposed plugin */
export const MAX_PROPOSED_CONTROLS = 64;
