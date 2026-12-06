// Dependencies
import { useEffect, useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';

// Components
import {
  AddPlugin,
  EditPlugin,
  EditProposal,
  HiddenBoards,
  Members,
  MyPlugins,
  Plugins,
  ProposeChanges,
  ProposePlugin,
  ReviewProposal,
  ReviewQueue
} from '../pages';
import AdminLayout from './admin-layout';
import RoleRoute from './role-route';

// Constants
import {
  EDIT_PLUGIN_ROUTE,
  EDIT_PROPOSAL_ROUTE,
  HIDDEN_BOARDS_PATH,
  MEMBERS_PATH,
  MY_PLUGINS_PATH,
  NEW_PLUGIN_PATH,
  PLUGINS_PATH,
  PROPOSE_CHANGES_ROUTE,
  PROPOSE_PLUGIN_PATH,
  REVIEW_PROPOSAL_ROUTE,
  REVIEW_QUEUE_PATH
} from '../utils/admin-paths/constants';

// Utils
import { isOwner, usesAuthorSpace } from '../utils/roles';

/**
 * Routes of the admin, in the frame of the side bar. The owner manages the catalogue:
 * `/plugins` lists the plugins, `/plugins/new` adds one, `/plugins/:id/edit` edits one. A member
 * or an author works in the author space: `/my-plugins` lists their plugins and proposals,
 * `/my-plugins/new` proposes a plugin, `/my-plugins/:id/changes` proposes changes to one of
 * theirs, `/my-plugins/proposals/:submissionId` fixes a proposal and sends it again. A page of
 * another space, or any other path, leads to the first page of the space of the member.
 */
const ROUTES = [{
  element: <AdminLayout />,
  children: [
    { path: PLUGINS_PATH, element: <RoleRoute canOpen={isOwner}><Plugins /></RoleRoute> },
    { path: NEW_PLUGIN_PATH, element: <RoleRoute canOpen={isOwner}><AddPlugin /></RoleRoute> },
    { path: EDIT_PLUGIN_ROUTE, element: <RoleRoute canOpen={isOwner}><EditPlugin /></RoleRoute> },
    { path: REVIEW_QUEUE_PATH, element: <RoleRoute canOpen={isOwner}><ReviewQueue /></RoleRoute> },
    { path: REVIEW_PROPOSAL_ROUTE, element: <RoleRoute canOpen={isOwner}><ReviewProposal /></RoleRoute> },
    { path: MEMBERS_PATH, element: <RoleRoute canOpen={isOwner}><Members /></RoleRoute> },
    { path: HIDDEN_BOARDS_PATH, element: <RoleRoute canOpen={isOwner}><HiddenBoards /></RoleRoute> },
    { path: MY_PLUGINS_PATH, element: <RoleRoute canOpen={usesAuthorSpace}><MyPlugins /></RoleRoute> },
    { path: PROPOSE_PLUGIN_PATH, element: <RoleRoute canOpen={usesAuthorSpace}><ProposePlugin /></RoleRoute> },
    { path: PROPOSE_CHANGES_ROUTE, element: <RoleRoute canOpen={usesAuthorSpace}><ProposeChanges /></RoleRoute> },
    { path: EDIT_PROPOSAL_ROUTE, element: <RoleRoute canOpen={usesAuthorSpace}><EditProposal /></RoleRoute> },
    { path: '*', element: <RoleRoute /> }
  ]
}];

/**
 * Root component of the admin: a data router, which lets the plugin form hold a navigation while
 * it has unsaved changes (docs/decisions/0016-data-router-in-the-admin.md). The router starts at
 * the address of the page, and stops listening to the history when the admin unmounts. It applies
 * each navigation at once, without a transition, so that a field that writes into the address,
 * as the search of the list does, never shows an older text than the one typed.
 *
 * @returns {import('react').ReactElement} The admin.
 */
const App = () => {
  const [router] = useState(() => createBrowserRouter(ROUTES));

  useEffect(() => () => router.dispose(), [router]);

  return <RouterProvider router={router} useTransitions={false} />;
};

export default App;
