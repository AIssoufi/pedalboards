// Dependencies
import { Fragment, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router';

// Components
import LinkSent from './link-sent';
import SignInChain from './sign-in-chain';
import SignInForm from './sign-in-form';

// Hooks
import useSignIn from './hooks/useSignIn';
import useLiveRegionText from '../../hooks/useLiveRegionText';
import useTurnstile from '../../hooks/useTurnstile';

// Redux
import { loadAccount, selectAccount } from '../../redux/account/slice';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import {
  BENEFITS,
  CHECK_ICON_PATH,
  CHECK_ICON_SIZE,
  CHECK_ICON_VIEW_BOX,
  ERROR_PARAM,
  EYEBROW_TEXT,
  HEADING_LINES,
  LEAVING_FOR_ADMIN_TEXT,
  PAGE_NAME
} from './constants';

// Utils
import { Env } from '../../utils';
import { buildPageTitle } from '../../utils/page-title';
import { isAdminAddress, leaveForAdmin, readNextPath } from '../../utils/sign-in-link';
import { readSignInError } from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);

// Public key of the Turnstile widget; without one, as in the tests, the page runs no check
const TURNSTILE_SITE_KEY = Env.get('turnstile_site_key') ?? '';

/**
 * Sign-in page, `/signin`: what an account gives, then a card to sign in with GitHub, Google or a
 * link by email, which also creates the account. Once signed in, the visitor goes back to the
 * page of its `next` parameter, the catalogue without one; a visitor already signed in goes
 * there at once. It shows the message of a sign-in that failed, which the API names in its
 * `error` parameter. A visually hidden status region, which enters the page empty and stays there,
 * reads the leaving for the admin once the session is read. Must be rendered inside a router and
 * inside the Redux store.
 */
const SignIn = () => {
  const dispatch = useDispatch();
  const { status } = useSelector(selectAccount);
  const { search } = useLocation();
  const nextPath = readNextPath(search);
  // Address to start the form from, once the visitor comes back to change it
  const [returnedEmail, setReturnedEmail] = useState('');

  const { containerRef, getToken } = useTurnstile({ siteKey: TURNSTILE_SITE_KEY });
  const {
    sentTo,
    hasResent,
    error,
    isBusy,
    pendingRequest,
    continueWith,
    requestLink,
    resendLink,
    changeEmail
  } = useSignIn({
    nextPath,
    getToken,
    initialError: readSignInError(new URLSearchParams(search).get(ERROR_PARAM))
  });

  const isSignedIn = status === ACCOUNT_STATUS.SIGNED_IN;
  // The admin sends the owner and the authors here, then takes them back once signed in
  const isNextOnAdmin = isAdminAddress(nextPath);
  const isLeavingForAdmin = isSignedIn && isNextOnAdmin;
  const isGoingBackOnSite = isSignedIn && !isNextOnAdmin;
  // The session is often read after the page arrives: the region enters the page empty, then
  // reads the leaving, even for a session the store already holds
  const statusText = useLiveRegionText({ text: isLeavingForAdmin ? LEAVING_FOR_ADMIN_TEXT : '' });

  useEffect(() => {
    if (status === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [dispatch, status]);

  useEffect(() => {
    if (isLeavingForAdmin) leaveForAdmin(nextPath);
  }, [isLeavingForAdmin, nextPath]);

  const handleChangeEmail = () => {
    setReturnedEmail(sentTo ?? '');
    changeEmail();
  };

  if (isGoingBackOnSite) return <Navigate to={nextPath} replace />;

  /**
   * Renders the page of a visitor who signs in: what an account gives, then the card.
   *
   * @returns {JSX.Element} The page.
   */
  const renderPage = () => (
    <div className="sign-in-page">
      <title>{PAGE_TITLE}</title>
      <meta name="robots" content="noindex" />
      <div className="sign-in-intro">
        <p className="sign-in-eyebrow">{EYEBROW_TEXT}</p>
        <h1 className="sign-in-heading" tabIndex={-1}>
          {HEADING_LINES.map((line, index) => (
            <Fragment key={line}>
              {index > 0 && ' '}
              <span className="sign-in-heading-line">{line}</span>
            </Fragment>
          ))}
        </h1>
        <ul className="sign-in-benefits">
          {BENEFITS.map(benefit => (
            <li key={benefit} className="sign-in-benefit">
              <svg
                className="sign-in-benefit-icon"
                width={CHECK_ICON_SIZE}
                height={CHECK_ICON_SIZE}
                viewBox={CHECK_ICON_VIEW_BOX}
                aria-hidden="true"
                focusable="false"
              >
                <path d={CHECK_ICON_PATH} />
              </svg>
              {benefit}
            </li>
          ))}
        </ul>
        <SignInChain />
      </div>
      <div className="sign-in-card">
        {sentTo ? (
          <LinkSent
            email={sentTo}
            hasResent={hasResent}
            error={error}
            isBusy={isBusy}
            onResend={resendLink}
            onChangeEmail={handleChangeEmail}
          />
        ) : (
          <SignInForm
            defaultEmail={returnedEmail}
            shouldFocusEmail={returnedEmail !== ''}
            error={error}
            isBusy={isBusy}
            pendingRequest={pendingRequest}
            onContinueWith={continueWith}
            onRequestLink={requestLink}
          />
        )}
        {/* The widget of Turnstile, which shows only when a person must answer it */}
        <div ref={containerRef} className="sign-in-turnstile" />
      </div>
    </div>
  );

  // The region stays in the page from its arrival, so that the leaving for the admin changes the
  // text of a region already there rather than one born with its text
  return (
    <>
      <p className="visually-hidden" role="status">{statusText}</p>
      {isLeavingForAdmin ? <p>{LEAVING_FOR_ADMIN_TEXT}</p> : renderPage()}
    </>
  );
};

export default SignIn;
