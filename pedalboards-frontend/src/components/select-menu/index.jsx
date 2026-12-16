// Dependencies
import { useId } from 'react';

// Hooks
import useSelectMenu from './hooks/useSelectMenu';

// Constants
import {
  CHECK_PATH, CHECK_SIZE, CHEVRON_PATH, CHEVRON_SIZE, ICON_VIEW_BOX, SELECT_MENU_VARIANTS
} from './constants';

// Utils
import { buildTriggerName, toOptionList } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link SelectMenu}.
 *
 * @typedef {Object} SelectMenuProps
 * @property {import('./utils').SelectMenuOption[]} [options=[]] - Options of the menu. Nothing
 *   renders without a usable one.
 * @property {string} [value] - Selected value: the first option when no option has it.
 * @property {(value: string) => void} [onChange] - Called with the value of a picked option other
 *   than the selected one.
 * @property {string} [name] - Name of a hidden field holding the selected value, so that a form
 *   reads it.
 * @property {string} [title] - Heading of the menu, in small capitals, which names its list.
 * @property {string} [label] - Name of the choice, read before the selected option by screen
 *   readers when the trigger has no visible label, such as `Search in`.
 * @property {string} [labelledBy] - Id of a visible label of the trigger, such as `Sort by`, read
 *   before the selected option. Takes the place of `label`.
 * @property {string} [triggerPrefix] - Muted text before the selected option in the trigger, such
 *   as `in`.
 * @property {'control' | 'surface'} [variant='surface'] - Look of the trigger: on the control
 *   background inside a field, or on the surface alone.
 */

/**
 * Dropdown that picks one option, as a native select does, in the look of the design: a trigger
 * that shows the selected option with a chevron, and a menu with a title, each option with a hint
 * line, the selected one in amber with a check. The trigger declares `aria-haspopup="listbox"` and
 * `aria-expanded`, the menu is a listbox of `role="option"` buttons with `aria-selected`, and the
 * keyboard follows the hook {@link useSelectMenu}.
 *
 * @param {SelectMenuProps} props
 */
const SelectMenu = ({
  options = [],
  value,
  onChange,
  name,
  title = '',
  label = '',
  labelledBy,
  triggerPrefix = '',
  variant = SELECT_MENU_VARIANTS.SURFACE
}) => {
  const baseId = useId();
  const optionList = toOptionList(options);
  const {
    isOpen,
    activeIndex,
    selectedIndex,
    rootRef,
    triggerRef,
    setOptionRef,
    toggle,
    pick,
    handleTriggerKeyDown,
    handleListKeyDown
  } = useSelectMenu({ options: optionList, value, onChange });

  if (optionList.length === 0) return null;

  const triggerId = `${baseId}-trigger`;
  const listId = `${baseId}-list`;
  const titleId = `${baseId}-title`;
  const selected = optionList[selectedIndex];
  const selectedText = selected.triggerLabel || selected.label;
  const isSurface = variant !== SELECT_MENU_VARIANTS.CONTROL;

  return (
    <div ref={rootRef} className={isSurface ? 'select-menu' : 'select-menu control'}>
      {name && <input type="hidden" name={name} value={selected.value} />}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="select-menu-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={labelledBy ? undefined : buildTriggerName({ label, selectedText })}
        aria-labelledby={labelledBy ? `${labelledBy} ${triggerId}` : undefined}
        onClick={toggle}
        onKeyDown={handleTriggerKeyDown}
      >
        {triggerPrefix && <span className="select-menu-prefix">{triggerPrefix}</span>}
        <span className="select-menu-value">{selectedText}</span>
        <svg
          className="select-menu-chevron"
          width={CHEVRON_SIZE}
          height={CHEVRON_SIZE}
          viewBox={ICON_VIEW_BOX}
          aria-hidden="true"
          focusable="false"
        >
          <path d={CHEVRON_PATH} />
        </svg>
      </button>
      {isOpen && (
        <div className="select-menu-popover">
          {title && <p id={titleId} className="select-menu-title">{title}</p>}
          {/* The keys of the focused option bubble here, from the buttons that hold the focus */}
          {/* eslint-disable-next-line jsx-a11y-x/interactive-supports-focus */}
          <div
            id={listId}
            role="listbox"
            className="select-menu-list"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label || undefined}
            onKeyDown={handleListKeyDown}
          >
            {optionList.map((option, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={option.value}
                  ref={element => setOptionRef({ index, element })}
                  type="button"
                  role="option"
                  className="select-menu-option"
                  aria-selected={isSelected}
                  tabIndex={index === activeIndex ? 0 : -1}
                  onClick={() => pick(index)}
                >
                  <span className="select-menu-option-text">
                    <span className="select-menu-option-label">{option.label}</span>
                    {option.hint && <span className="select-menu-option-hint">{option.hint}</span>}
                  </span>
                  {isSelected && (
                    <svg
                      className="select-menu-check"
                      width={CHECK_SIZE}
                      height={CHECK_SIZE}
                      viewBox={ICON_VIEW_BOX}
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d={CHECK_PATH} />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectMenu;
