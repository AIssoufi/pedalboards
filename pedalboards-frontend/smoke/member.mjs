// The member that the smoke test signs in, and the answers of the API to them

// Fixtures
import FIXTURE_PLUGINS from './fixtures/plugins.json' with { type: 'json' };

// Constants
import { SESSION_PATHNAME } from './constants.mjs';

/** Member signed in. */
const MEMBER = {
  id: 'member', name: 'Sam', email: 'sam@example.com', role: 'member'
};

/** Pedalboard of the member. */
const MEMBER_BOARD = {
  id: 'rig',
  name: 'Rig',
  pedals: [{ id: FIXTURE_PLUGINS[0]._id, isOn: true }],
  description: '',
  isPublic: false,
  isHidden: false,
  hiddenReason: '',
  slug: 'rig',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z'
};

/**
 * Answers the API as it answers a signed-in member. Tried before the fixture routes, which the
 * page set first.
 *
 * @param {Object} params
 * @param {import('@playwright/test').Page} params.page - Page of the test.
 * @param {Array<typeof MEMBER_BOARD>} [params.boards] - Pedalboards of the member, only
 *   MEMBER_BOARD by default.
 * @returns {Promise<void>} Resolves once the routes are set.
 */
const signIn = ({ page, boards = [MEMBER_BOARD] }) => {
  const answers = {
    [SESSION_PATHNAME]: { user: MEMBER, session: { id: 'session', userId: MEMBER.id } },
    '/api/me/favourites': { data: [] },
    '/api/me/boards': { data: boards }
  };

  return page.route(
    url => Object.hasOwn(answers, url.pathname),
    route => route.fulfill({ json: answers[new URL(route.request().url()).pathname] })
  );
};

export { MEMBER_BOARD, signIn };
