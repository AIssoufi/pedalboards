// Dependencies
import { Navigate, useOutletContext } from 'react-router';

// Utils
import { toHomePath } from '../../utils/roles';

/**
 * Props of RoleRoute.
 *
 * @typedef {Object} RoleRouteProps
 * @property {(member: Object | null) => boolean} [canOpen] - Whether the signed-in member may open
 *   the page. Without it, no one may, and the route always leads home.
 * @property {import('react').ReactNode} [children] - The page.
 */

/**
 * Shows a page of the admin to the members whose role may open it, and sends anyone else to the
 * first page of their own space: the list of the plugins for the owner, their own plugins for a
 * member or an author. It reads the member that AdminLayout gives its outlet.
 *
 * @param {RoleRouteProps} props
 * @returns {import('react').ReactElement | import('react').ReactNode} The page, or the redirect.
 */
const RoleRoute = ({ canOpen = () => false, children = null }) => {
  const member = useOutletContext()?.member ?? null;

  if (!canOpen(member)) return <Navigate to={toHomePath(member)} replace />;

  return children;
};

export default RoleRoute;
