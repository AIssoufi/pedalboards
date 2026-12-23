// Components
import FilterChips from '../filter-chips';

// Constants
import { SYSTEM_NAMES } from '../../../../constants/plugin-facts';
import { SYSTEM_HEADING } from '../constants';

/**
 * Props of {@link SystemChips}.
 *
 * @typedef {Object} SystemChipsProps
 * @property {string | null} [selectedSystem=null] - System picked, a key of SYSTEM_NAMES, whose chip
 *   is pressed. "All" is pressed without one, or for a system that the site does not know.
 * @property {(system: string | null) => void} [onChange] - Called with the system of a chip, or
 *   null for "All".
 * @property {number} [headingLevel=2] - Level of the heading of the group.
 */

/**
 * Chips that pick the system that the plugins are known to run on, "All" first. The site knows the
 * systems by itself, so the chips are always there, whatever the API answers.
 *
 * @param {SystemChipsProps} props
 */
const SystemChips = ({ selectedSystem = null, onChange, headingLevel }) => (
  <FilterChips
    heading={SYSTEM_HEADING}
    headingLevel={headingLevel}
    chips={[...SYSTEM_NAMES].map(([system, name]) => ({
      value: system, label: name, isPicked: system === selectedSystem
    }))}
    onPick={onChange}
  />
);

export default SystemChips;
