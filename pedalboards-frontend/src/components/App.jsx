// Dependencies
import { Fragment } from 'react';
import {
  BrowserRouter, Navigate, Route, Routes
} from 'react-router';

// Components
import {
  AccountSettings,
  Board,
  Compare,
  LegalNotice,
  MyBoards,
  NotFound,
  Plugins,
  PedalboardDetails,
  Privacy,
  PublicBoard,
  SignIn,
  Terms
} from '../pages';

import {
  Header,
  Main,
  SiteFooter
} from '.';

// Constants
import {
  ACCOUNT_SETTINGS_PATHNAME,
  ANY_OTHER_ROUTE,
  BOARD_PATHNAME,
  COMPARE_PATHNAME,
  HOME_PATHNAME,
  LEGAL_NOTICE_PATHNAME,
  MY_BOARDS_PATHNAME,
  PLUGIN_DETAILS_ROUTE,
  PLUGINS_PATHNAME,
  PRIVACY_PATHNAME,
  PUBLIC_BOARD_ROUTE,
  SIGN_IN_PATHNAME,
  TERMS_PATHNAME
} from '../constants/routes';

/**
 * Root component of the app: the router, the header and the footer shown on every page, and the
 * main area with its routes. `/plugins` lists the plugins, `/plugin/:id` shows the details of one,
 * `/board` builds a pedalboard, `/compare` compares some side by side, `/signin` signs the visitor
 * in, `/me/boards` lists the pedalboards of the member, `/b/:slug` shows a public one,
 * `/privacy`, `/terms` and `/legal` hold the legal texts, `/` redirects to `/plugins`, and any
 * other path shows the missing page, as an id that the API does not know does. Must be rendered
 * inside a react-redux `<Provider>`, since its header and its pages read the store; it provides
 * the router itself.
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
          <Route path={SIGN_IN_PATHNAME} element={<SignIn />} />
          <Route path={MY_BOARDS_PATHNAME} element={<MyBoards />} />
          <Route path={ACCOUNT_SETTINGS_PATHNAME} element={<AccountSettings />} />
          <Route path={PUBLIC_BOARD_ROUTE} element={<PublicBoard />} />
          <Route path={PRIVACY_PATHNAME} element={<Privacy />} />
          <Route path={TERMS_PATHNAME} element={<Terms />} />
          <Route path={LEGAL_NOTICE_PATHNAME} element={<LegalNotice />} />
          <Route path={ANY_OTHER_ROUTE} element={<NotFound />} />
        </Routes>
      </Main>
      <SiteFooter />
    </Fragment>
  </BrowserRouter>
);

export default App;
