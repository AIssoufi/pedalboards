// Style
import './style.scss';

/**
 * Grey card in the shape of a plugin card, with a shimmer, that holds the place of a card while
 * its page loads. Screen readers skip it: the page announces the waiting.
 */
const PluginCardPlaceholder = () => (
  <div className="plugin-card-placeholder" aria-hidden="true">
    <div className="plugin-card-placeholder-stage">
      <span className="plugin-card-placeholder-pedal" />
    </div>
    <div className="plugin-card-placeholder-body">
      <span className="plugin-card-placeholder-line title" />
      <span className="plugin-card-placeholder-line brand" />
      <span className="plugin-card-placeholder-tags">
        <span className="plugin-card-placeholder-line tag" />
        <span className="plugin-card-placeholder-line tag" />
      </span>
    </div>
  </div>
);

export default PluginCardPlaceholder;
