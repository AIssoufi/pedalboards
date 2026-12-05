// Dependencies
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

// Components
import { PluginForm, RequestError } from '../../components';

// Services
import { PedalboardService } from '../../services';

// Helpers
import { RequestHelper } from '../../helpers';

// Constants
import { LOADING_TEXT, NO_PLUGIN_MESSAGE, PAGE_TITLE } from './constants';

// Utils
import { readPlugin, readSavedMessage } from './utils';

// Style
import './style.scss';

/**
 * Page that edits the plugin of the route id: it loads the plugin, then fills the plugin form
 * with it. A new route id empties the page, then loads its plugin, and an answer for a previous
 * id is ignored. The message of a save that the navigation carries, such as the creation of the
 * plugin, shows in a toast once, then leaves the history, so that a reload does not show it again.
 *
 * @returns {import('react').ReactElement} The page.
 */
const EditPlugin = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [plugin, setPlugin] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [shownId, setShownId] = useState(id);
  const [savedMessage, setSavedMessage] = useState(() => readSavedMessage(location.state));
  const carriesSavedMessage = readSavedMessage(location.state) !== '';

  // A new route id empties the page during the render, so that the plugin of the previous id
  // never shows for a frame
  if (shownId !== id) {
    setShownId(id);
    setPlugin(null);
    setErrorMessage('');
    setSavedMessage(readSavedMessage(location.state));
  }

  // The message is kept by the page: the entry of the history drops it
  useEffect(() => {
    if (carriesSavedMessage) navigate(location.pathname, { replace: true });
  }, [carriesSavedMessage, location.pathname, navigate]);

  useEffect(() => {
    if (!id) return undefined;

    // False once the route names another plugin or the page is left: the answer is then ignored
    let isRoutePlugin = true;

    PedalboardService.getPlugin(id)
      .then((response) => {
        if (!isRoutePlugin) return;

        const loadedPlugin = readPlugin(response);
        setPlugin(loadedPlugin);
        setErrorMessage(loadedPlugin ? '' : NO_PLUGIN_MESSAGE);
      }, (error) => {
        if (isRoutePlugin) setErrorMessage(RequestHelper.readErrorMessage(error));
      });

    return () => {
      isRoutePlugin = false;
    };
  }, [id]);

  if (plugin) {
    // The key mounts a new form for each plugin: the form reads its plugin once
    return <PluginForm key={plugin._id} plugin={plugin} savedMessage={savedMessage} />;
  }

  return (
    <div className="edit-plugin">
      <h1>{PAGE_TITLE}</h1>
      {errorMessage === '' && <p className="edit-plugin-loading" role="status">{LOADING_TEXT}</p>}
      <RequestError message={errorMessage} />
    </div>
  );
};

export default EditPlugin;
