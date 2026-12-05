// Constants
import { GITHUB_MARK_PATH } from '../../../../components/header/constants';
import { SIGN_IN_PROVIDERS } from '../../../../services/constants';
import { GOOGLE_MARK_PARTS, PROVIDER_ICON_SIZE, PROVIDER_ICON_VIEW_BOX } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link ProviderIcon}.
 *
 * @typedef {Object} ProviderIconProps
 * @property {string} [provider] - One of SIGN_IN_PROVIDERS.
 */

/**
 * Mark of a provider on its sign-in button: that of GitHub, of the color of the text, or that of
 * Google, in its four colors. Screen readers skip it: the button names the provider. Nothing for
 * another provider.
 *
 * @param {ProviderIconProps} props
 */
const ProviderIcon = ({ provider }) => {
  const isGitHub = provider === SIGN_IN_PROVIDERS.GITHUB;
  const isGoogle = provider === SIGN_IN_PROVIDERS.GOOGLE;
  if (!isGitHub && !isGoogle) return null;

  return (
    <svg
      className="provider-icon"
      width={PROVIDER_ICON_SIZE}
      height={PROVIDER_ICON_SIZE}
      viewBox={PROVIDER_ICON_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      {isGitHub && <path className="provider-icon-github" d={GITHUB_MARK_PATH} />}
      {isGoogle && GOOGLE_MARK_PARTS.map(({ className, d }) => <path key={className} className={className} d={d} />)}
    </svg>
  );
};

export default ProviderIcon;
