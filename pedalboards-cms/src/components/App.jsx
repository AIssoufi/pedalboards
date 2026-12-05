// Dependencies
import {
  BrowserRouter, Navigate, Route, Routes
} from 'react-router';

// Components
import { EditPlugin, MyPlugins } from '../pages';
import { AddPlugin, AdminLayout } from '.';

// Constants
import {
  EDIT_PLUGIN_ROUTE, NEW_PLUGIN_PATH, PLUGINS_PATH
} from '../utils/admin-paths/constants';

/**
 * Root component of the admin: the router and the frame of the side bar around the page of the
 * route. `/plugins` lists the plugins, `/plugins/new` adds one, `/plugins/:id/edit` edits one,
 * and any other path redirects to the list.
 *
 * @returns {import('react').ReactElement} The admin.
 */
const App = () => (
  <BrowserRouter>
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path={PLUGINS_PATH} element={<MyPlugins />} />
        <Route path={NEW_PLUGIN_PATH} element={<AddPlugin />} />
        <Route path={EDIT_PLUGIN_ROUTE} element={<EditPlugin />} />
        <Route path="*" element={<Navigate to={PLUGINS_PATH} replace />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;
