// Dependencies
import {
  useCallback, useEffect, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Link, Navigate, useLocation, useNavigate, useSearchParams
} from 'react-router';

// Components
import AccountDeleted from './account-deleted';
import DeleteAccount from './delete-account';
import PluginLinks from './plugin-links';
import ProfileForm from './profile-form';
import SettingsNav from './settings-nav';
import SettingsSection from './settings-section';
import SignInMethods from './sign-in-methods';

// Hooks
import useAccountData from './hooks/useAccountData';

// Redux
import {
  accountDeleted, loadAccount, memberRenamed, selectAccount
} from '../../redux/account/slice';

// Constants
import { ACCOUNT_SETTINGS_PATHNAME, PRIVACY_PATHNAME } from '../../constants/routes';
import { ACCOUNT_STATUS, MEMBER_ROLES } from '../../redux/account/constants';
import { MEMBER_EXPORT_PATH } from '../../services/constants';
import {
  DATA_USE_TEXT,
  DOWNLOAD_ICON_PATH,
  DOWNLOAD_TEXT,
  ICON_SIZE,
  ICON_VIEW_BOX,
  LINK_ERROR_PARAM,
  LOAD_ERROR_TEXT,
  LOAD_STATUSES,
  LOADING_TEXT,
  NAV_LABEL,
  PAGE_NAME,
  RETRY_TEXT,
  SECTIONS,
  SIGN_IN_AGAIN_PARAM,
  SIGN_IN_AGAIN_VALUE
} from './constants';

// Utils
import { Env } from '../../utils';
import { buildPageTitle } from '../../utils/page-title';
import { buildSignInHref } from '../../utils/sign-in-link';
import { pickActiveSectionId, toPluginsText, toSectionList } from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);

// Where a signed-out visitor goes: the sign-in page, which comes back here
const SIGN_IN_HREF = buildSignInHref(ACCOUNT_SETTINGS_PATHNAME);

// Address of the admin, whose author space the Plugins section opens; empty where the build gives none
const ADMIN_ORIGIN = Env.get('backend');

// The parameters of the way back from GitHub, Google or a sign-in link, which show once
const RETURN_PARAMS = Object.freeze([LINK_ERROR_PARAM, SIGN_IN_AGAIN_PARAM]);

// Hash of the Sign-in methods section, where signing in again comes back to
const SIGN_IN_METHODS_HASH = `#${SECTIONS.SIGN_IN_METHODS.id}`;

/**
 * Account settings, `/me/settings`: the display name of the member, their GitHub and Google
 * accounts and the sign-in link to their address, for a member or an author the links to the
 * author space of the admin, a copy of their data to download, and the deletion of their account,
 * each in a section that the side list links to. Once deleted, a
 * goodbye replaces the settings and the member is signed out. A signed-out visitor goes to the
 * sign-in page, which comes back here. Must be rendered inside a router and inside the Redux store.
 */
const AccountSettings = () => {
  const dispatch = useDispatch();
  const { status: accountStatus, member } = useSelector(selectAccount);
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSignedIn = accountStatus === ACCOUNT_STATUS.SIGNED_IN;
  const {
    status, profile, methods, reload, replaceProfile, replaceMethods
  } = useAccountData({ isEnabled: isSignedIn });
  // Why the last link of a GitHub or Google account failed, or signing in again, read once from the address
  const [linkErrorCode] = useState(() => searchParams.get(LINK_ERROR_PARAM));
  const [isSignInAgainReturn] = useState(() => searchParams.get(SIGN_IN_AGAIN_PARAM) === SIGN_IN_AGAIN_VALUE);
  // Signing in again comes back to Sign-in methods, whose list then takes the focus
  const [isMethodsReturn] = useState(() => hash === SIGN_IN_METHODS_HASH);
  const [isDeleted, setIsDeleted] = useState(false);
  // The Plugins section shows to the roles that propose plugins
  const role = member?.role;
  const sections = toSectionList(role);
  const pluginsText = toPluginsText({ role, pluginCount: profile?.pluginCount });
  const isAuthor = role === MEMBER_ROLES.AUTHOR;

  useEffect(() => {
    if (accountStatus === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [accountStatus, dispatch]);

  // The error shows once: a reload of the page does not show it again. The section linked stays
  useEffect(() => {
    if (!RETURN_PARAMS.some(param => searchParams.has(param))) return;
    const params = new URLSearchParams(searchParams);
    RETURN_PARAMS.forEach(param => params.delete(param));
    const search = params.size > 0 ? `?${params}` : '';
    navigate({ search, hash }, { replace: true });
  }, [hash, navigate, searchParams]);

  // Runs once the goodbye shows, so that the end of the session never sends it to the sign-in
  useEffect(() => {
    if (isDeleted) dispatch(accountDeleted());
  }, [dispatch, isDeleted]);

  const handleSaved = useCallback((savedProfile) => {
    replaceProfile(savedProfile);
    dispatch(memberRenamed(savedProfile?.name));
  }, [dispatch, replaceProfile]);

  const handleDeleted = useCallback(() => setIsDeleted(true), []);

  if (isDeleted) {
    return (
      <div className="account-settings">
        <title>{PAGE_TITLE}</title>
        <meta name="robots" content="noindex" />
        <AccountDeleted />
      </div>
    );
  }
  if (accountStatus === ACCOUNT_STATUS.SIGNED_OUT) return <Navigate to={SIGN_IN_HREF} replace />;

  const renderSections = () => {
    if (status === LOAD_STATUSES.FAILED) {
      return (
        <div className="account-settings-failed">
          <p className="account-settings-failed-text" role="alert">{LOAD_ERROR_TEXT}</p>
          <button type="button" className="account-settings-retry" onClick={reload}>{RETRY_TEXT}</button>
        </div>
      );
    }
    if (status !== LOAD_STATUSES.READY) return <p className="account-settings-loading">{LOADING_TEXT}</p>;

    return (
      <>
        <SettingsSection {...SECTIONS.PROFILE}>
          <ProfileForm profile={profile} onSaved={handleSaved} />
        </SettingsSection>
        <SettingsSection {...SECTIONS.SIGN_IN_METHODS}>
          <SignInMethods
            email={profile.email}
            methods={methods}
            onMethodsChange={replaceMethods}
            linkErrorCode={linkErrorCode}
            isSignInAgainReturn={isSignInAgainReturn}
            signInMethod={profile.signInMethod}
            hasInitialFocus={isMethodsReturn}
          />
        </SettingsSection>
        {pluginsText !== '' && (
          <SettingsSection {...SECTIONS.PLUGINS} description={pluginsText}>
            <PluginLinks adminOrigin={ADMIN_ORIGIN} isAuthor={isAuthor} />
          </SettingsSection>
        )}
        <SettingsSection {...SECTIONS.YOUR_DATA}>
          <div className="account-settings-data">
            <a className="account-settings-download" href={MEMBER_EXPORT_PATH} download>
              <svg width={ICON_SIZE} height={ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
                <path d={DOWNLOAD_ICON_PATH} />
              </svg>
              {DOWNLOAD_TEXT}
            </a>
            <Link className="account-settings-data-use" to={PRIVACY_PATHNAME}>{DATA_USE_TEXT}</Link>
          </div>
        </SettingsSection>
        <SettingsSection {...SECTIONS.DELETE}>
          <DeleteAccount isOwner={profile.role === MEMBER_ROLES.OWNER} onDeleted={handleDeleted} />
        </SettingsSection>
      </>
    );
  };

  return (
    <div className="account-settings">
      <title>{PAGE_TITLE}</title>
      <meta name="robots" content="noindex" />
      <div className="account-settings-body">
        <SettingsNav label={NAV_LABEL} sections={sections} activeId={pickActiveSectionId({ hash, sections })} />
        <div className="account-settings-main">
          <h1 className="account-settings-heading" tabIndex={-1}>{PAGE_NAME}</h1>
          {renderSections()}
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;
