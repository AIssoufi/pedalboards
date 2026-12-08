// The details of a plugin are not exported here: the details page loads them in their own chunk,
// which an import from this barrel would bring back into the main one
import CompareTray from './compare-tray';
import ErrorBoundary from './error-boundary';
import GhostPedal from './ghost-pedal';
import Header from './header';
import Loader from './loader';
import Main from './main';
import Pagination from './pagination';
import PedalboardDetailsLoading from './pedalboard-details-loading';
import Plugin from './plugin';
import PluginGrid from './plugin-grid';
import Search from './search';
import SiteFooter from './site-footer';

export {
  CompareTray,
  ErrorBoundary,
  GhostPedal,
  Header,
  Loader,
  Main,
  Pagination,
  PedalboardDetailsLoading,
  Plugin,
  PluginGrid,
  Search,
  SiteFooter
};
