// Dependencies
import { Fragment } from 'react';
import {
  BrowserRouter, Navigate, Route, Routes
} from 'react-router';

// Components
import {
  Board,
  Compare,
  NotFound,
  Plugins,
  PedalboardDetails
} from '../pages';

import {
  Header,
  Main
} from '.';

// Constants
import {
  ANY_OTHER_ROUTE, BOARD_PATHNAME, COMPARE_PATHNAME, HOME_PATHNAME, PLUGIN_DETAILS_ROUTE, PLUGINS_PATHNAME
} from '../constants/routes';

/**
 * Root component of the app: the router, the header shown on every page and the main area with
 * its routes. `/plugins` lists the plugins, `/plugin/:id` shows the details of one, `/board`
 * builds a pedalboard, `/compare` compares some side by side, `/` redirects to `/plugins`, and any
 * other path shows the missing page, as an id that the API does not know does. Must be rendered
 * inside a react-redux `<Provider>`, since its header and its pages read the store; it provides the
 * router itself.
 */
const App = () => (
  <BrowserRouter>
    <Fragment>
      <Header />
      <Main>
        <Routes>
          <Route path={HOME_PATHNAME} element={<Navigate to={PLUGINS_PATHNAME} replace />} />
          <Route path={PLUGINS_PATHNAME} element={<Plugins />} />
          <Route path={PLUGIN_DETAILS_ROUTE} element={<PedalboardDetails />} />
          <Route path={BOARD_PATHNAME} element={<Board />} />
          <Route path={COMPARE_PATHNAME} element={<Compare />} />
          <Route path={ANY_OTHER_ROUTE} element={<NotFound />} />
        </Routes>
      </Main>
    </Fragment>
  </BrowserRouter>
);

export default App;
