// Components
import Loader from '../loader';

// Style
import './style.scss';

/**
 * Place of the details of a plugin while they load, with the loader centered in it and no box
 * around it. The page of the plugin shows it while the chunk of the details downloads, and the
 * details while the plugin is fetched, so the loader never moves from one wait to the other. It
 * stays in the main chunk for that reason. The loader is no status: the page reads the waiting in
 * its own status region.
 */
const PedalboardDetailsLoading = () => (
  <div className="pedalboard-details-loading">
    <Loader isAnnounced={false} />
  </div>
);

export default PedalboardDetailsLoading;
