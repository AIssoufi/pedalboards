// Dependencies
import { Outlet } from 'react-router';

// Components
import Sidebar from './sidebar';

// Style
import './style.scss';

/**
 * Frame of every page of the admin: the side bar, then the page of the route in the main area.
 * Rendered as the layout route of the admin, inside its router.
 *
 * @returns {import('react').ReactElement} The frame.
 */
const AdminLayout = () => (
  <div className="admin-layout">
    <Sidebar />
    <main className="admin-main">
      <Outlet />
    </main>
  </div>
);

export default AdminLayout;
