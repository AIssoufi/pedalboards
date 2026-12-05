// Dependencies
import { useState, useEffect } from 'react';
import { useParams } from 'react-router';

// Components
import { AddPlugin, RequestError } from '../../components';

// Services
import { PedalboardService } from '../../services';

// Helpers
import { RequestHelper } from '../../helpers';

// Constants
import { NO_PLUGIN } from './constants';

// Style
import './style.scss';

/**
 * Page that edits the plugin of the route id: it loads the plugin, then fills the plugin form
 * with it. A new route id empties the form and the error, then loads its plugin, and an answer
 * for a previous id is ignored.
 *
 * @returns {import('react').ReactElement} The page.
 */
const EditPlugin = () => {
  const [plugin, setPlugin] = useState(NO_PLUGIN);
  const [errorMessage, setErrorMessage] = useState('');
  const { id } = useParams();
  const [shownId, setShownId] = useState(id);

  // A new route id empties the form and the error during the render, so that the plugin of the
  // previous id never shows for a frame
  if (shownId !== id) {
    setShownId(id);
    setPlugin(NO_PLUGIN);
    setErrorMessage('');
  }

  useEffect(() => {
    if (!id) return undefined;

    // False once the route names another plugin or the page is left: the answer is then ignored
    let isRoutePlugin = true;

    PedalboardService.getPlugin(id)
      .then((response) => {
        if (!isRoutePlugin) return;

        const { data } = response || {};
        const isPlugin = typeof data === 'object' && data !== null && !Array.isArray(data);

        setPlugin(isPlugin ? data : NO_PLUGIN);
        setErrorMessage('');
      }, (error) => {
        if (isRoutePlugin) setErrorMessage(RequestHelper.readErrorMessage(error));
      });

    return () => {
      isRoutePlugin = false;
    };
  }, [id]);

  return (
    <div className="edit-plugin">
      <RequestError message={errorMessage} />
      {/* The key mounts a new form once the plugin is loaded: its fields read their values once */}
      <AddPlugin key={plugin._id} {...plugin} edit id={id} />
    </div>
  );
};

export default EditPlugin;
