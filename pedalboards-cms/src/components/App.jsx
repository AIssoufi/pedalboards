// Dependencies
import { useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

// Components
import { AddPlugin, EditPlugin, Plugins } from '../pages';
import AdminLayout from './admin-layout';

// Constants
import {
  EDIT_PLUGIN_ROUTE, NEW_PLUGIN_PATH, PLUGINS_PATH
} from '../utils/admin-paths/constants';

/**
 * Routes of the admin, in the frame of the side bar: `/plugins` lists the plugins,
 * `/plugins/new` adds one, `/plugins/:id/edit` edits one, and any other path redirects to the
 * list.
 */
const ROUTES = [{
  element: <AdminLayout />,
  children: [
    { path: PLUGINS_PATH, element: <Plugins /> },
    { path: NEW_PLUGIN_PATH, element: <AddPlugin /> },
    { path: EDIT_PLUGIN_ROUTE, element: <EditPlugin /> },
    { path: '*', element: <Navigate to={PLUGINS_PATH} replace /> }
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
