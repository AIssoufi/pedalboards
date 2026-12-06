// Texts of the link preview of a public pedalboard (decision 0018), which the Worker writes into
// the title and the Open Graph tags of its page.
import { MAX_PREVIEW_DESCRIPTION_LENGTH, SITE_NAME } from '../constants.js';

/** Runs of spaces and line breaks, which a preview shows as one space */
const SPACES = /\s+/gu;

/** Mark of a text cut short */
const ELLIPSIS = '…';

/**
 * Cuts a text to a number of characters, at the last space before it when there is one, and marks
 * the cut. An emoji counts as one character, and is never split.
 *
 * @param {Object} params
 * @param {string} params.text - Text to cut.
 * @param {number} params.maxLength - Most characters of the result, its mark included.
 * @returns {string} The text, whole when short enough.
 */
export const cutAtWord = ({ text, maxLength }) => {
	const characters = [...text];
	if (characters.length <= maxLength) return text;
	const kept = characters.slice(0, maxLength - ELLIPSIS.length).join('');
	const lastSpace = kept.lastIndexOf(' ');
	const cut = lastSpace > 0 ? kept.slice(0, lastSpace) : kept;
	return `${cut.trimEnd()}${ELLIPSIS}`;
};

/**
 * Builds the title of the page of a public pedalboard, as the site titles its pages.
 *
 * @param {{ name: string }} board - The pedalboard.
 * @returns {string} Such as `Funky wah rig - Pedalboards`.
 */
export const buildPreviewTitle = ({ name }) => `${name} - ${SITE_NAME}`;

/**
 * Builds the description of the preview of a public pedalboard: its own description on one line,
 * cut to MAX_PREVIEW_DESCRIPTION_LENGTH characters, or else a sentence on its chain and its author.
 *
 * @param {import('../db/boards.js').PublicBoard} board - The pedalboard.
 * @returns {string} Such as `A pedalboard of 4 pedals by Léa Martin, shared on Pedalboards.`
 */
export const buildPreviewDescription = ({ description, pedals, author }) => {
	const text = description.replace(SPACES, ' ').trim();
	if (text !== '') return cutAtWord({ text, maxLength: MAX_PREVIEW_DESCRIPTION_LENGTH });

	const count = pedals.length;
	const chain = count === 0 ? 'An empty pedalboard' : `A pedalboard of ${count} ${count === 1 ? 'pedal' : 'pedals'}`;
	const authorName = author.name.replace(SPACES, ' ').trim();
	const byline = authorName === '' ? '' : ` by ${authorName}`;
	return `${chain}${byline}, shared on ${SITE_NAME}.`;
};
