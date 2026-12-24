// Dependencies
import { useId } from 'react';

// Components
import FilterHeading from '../filter-heading';

// Constants
import { ALL_LABEL } from '../constants';

// Style
import './style.scss';

/**
 * Value of a filter, as a chip shows it.
 *
 * @typedef {Object} FilterChip
 * @property {string} value - Value of the filter that the chip picks, unique in the group.
 * @property {string} label - Text of the chip.
 * @property {boolean} isPicked - Whether the value is the one picked, which presses the chip.
 */

/**
 * Props of {@link FilterChips}.
 *
 * @typedef {Object} FilterChipsProps
 * @property {string} [heading] - Heading of the group, which names it.
 * @property {number} [headingLevel=2] - Level of the heading of the group.
 * @property {Array<FilterChip>} [chips=[]] - Chips of the values, after "All". "All" is pressed
 *   while none of them is.
 * @property {(value: string | null) => void} [onPick] - Called with the value of a chip, or null
 *   for "All".
 * @property {import('react').Ref<HTMLDivElement>} [ref] - Group of the chips, which takes the focus
 *   when what had it leaves the page.
 */

/**
 * Chips that pick one value of a filter of the catalogue, "All" first, each a toggle button whose
 * pressed state shows the value picked, in a group named by its heading. The filters by system and
 * by category share it.
 *
 * @param {FilterChipsProps} props
 */
const FilterChips = ({
  heading, headingLevel, chips = [], onPick, ref
}) => {
  const headingId = useId();
  const isAllPicked = !chips.some(chip => chip.isPicked);

  return (
    <div className="filter-chips">
      <FilterHeading id={headingId} level={headingLevel}>{heading}</FilterHeading>
      <div ref={ref} className="filter-chips-list" role="group" aria-labelledby={headingId} tabIndex={-1}>
        <button type="button" className="filter-chip" aria-pressed={isAllPicked} onClick={() => onPick?.(null)}>
          {ALL_LABEL}
        </button>
        {chips.map(({ value, label, isPicked }) => (
          <button
            key={value}
            type="button"
            className="filter-chip"
            aria-pressed={isPicked}
            onClick={() => onPick?.(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FilterChips;
