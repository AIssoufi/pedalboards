import { Router } from 'express';

import {
	CACHED_READ_PATHS, MESSAGES, ORDER_PARAMETER, PLUGIN_ID_PARAMETER
} from '../constants.js';
import { findPublicBoard } from '../db/boards.js';
import { countPlugins, findPluginById, findPluginFacets, findPluginPage } from '../db/plugins.js';
import { setReadCacheHeaders } from '../middlewares.js';
import { isBoardSlug } from '../utils/board-input.js';
import { parseFilters, parseSearchText } from '../utils/filters.js';
import { parseFacetFilters, parsePluginIds } from '../utils/plugin-facets.js';
import { parsePluginOrder } from '../utils/plugin-order.js';
import { countPages, parsePagination } from '../utils/pagination.js';

/**
 * Builds the router of the read routes, which anyone may call: the plugins, and the public
 * pedalboards.
 *
 * @param {D1Database} db - Database of the plugins and the accounts.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createReadRouter = db => {
	const router = Router();
	router.use(CACHED_READ_PATHS, setReadCacheHeaders);

	// Number of plugins whose name holds the `name` parameter
	router.get('/plugins/count', async (req, res) => {
		const name = parseSearchText(req.query.name);
		const count = await countPlugins({ db, filters: name ? { name } : {} });
		res.json({ msg: MESSAGES.pluginsCount, data: count });
	});

	// Each brand and each category, with the number of plugins that have it
	router.get('/facets', async (req, res) => {
		const facets = await findPluginFacets({ db });
		res.json({ msg: MESSAGES.facetsFound, data: facets });
	});

	// One page of the plugins, with the `page`, `pagesize`, `filterby[<field>]`, `brand`, `category`,
	// `id` and `orderby` parameters
	router.get('/plugins', async (req, res) => {
		const { page, pageSize } = parsePagination(req.query);
		const filters = parseFilters(req.query);
		const facets = parseFacetFilters(req.query);
		const ids = parsePluginIds(req.query[PLUGIN_ID_PARAMETER]);
		const order = parsePluginOrder(req.query[ORDER_PARAMETER]);
		const { data, count } = await findPluginPage({ db, page, pageSize, filters, facets, ids, order });
		res.json({
			msg: MESSAGES.pluginsFound,
			data,
			count,
			currentPage: page,
			numberPages: countPages({ count, pageSize })
		});
	});

	router.get('/plugin/:id', async (req, res) => {
		const plugin = await findPluginById({ db, id: req.params.id });
		if (!plugin) {
			res.status(404).json({ msg: MESSAGES.pluginNotFound });
			return;
		}
		res.json({ msg: MESSAGES.pluginFound, data: plugin });
	});

	// A public pedalboard, by the slug of its page. A private board, a deleted one, a board of a
	// suspended member and a slug that createBoardSlug cannot draw answer the same 404. No cache
	// keeps it, so that a board made private leaves at once
	router.get('/boards/:slug', async (req, res) => {
		const { slug } = req.params;
		const board = isBoardSlug(slug) ? await findPublicBoard({ db, slug }) : null;
		res.set('Cache-Control', 'no-store');
		if (!board) {
			res.status(404).json({ msg: MESSAGES.boardNotFound });
			return;
		}
		res.json({ msg: MESSAGES.boardFound, data: board });
	});

	return router;
};
