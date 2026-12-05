// Dependencies
import { Fragment } from 'react';

// Components
import { GhostPedal } from '../../../components';

// Constants
import { GHOST_PEDAL_TONES } from '../../../components/ghost-pedal/constants';
import { CHAIN_PEDALS } from './constants';

// Style
import './style.scss';

/**
 * Drawing beside the sign-in form: three pedals of the catalogue, linked by amber cables, as a
 * board that an account keeps. Screen readers skip it: the list above it says what an account
 * gives.
 */
const SignInChain = () => (
  <div className="sign-in-chain" aria-hidden="true">
    {CHAIN_PEDALS.map(({ label, name, knobCount }, index) => (
      <Fragment key={name}>
        {index > 0 && <span className="sign-in-chain-cable" />}
        <GhostPedal
          className="sign-in-chain-pedal"
          tone={GHOST_PEDAL_TONES.STRONG}
          knobCount={knobCount}
          label={label}
          name={name}
        />
      </Fragment>
    ))}
  </div>
);

export default SignInChain;
