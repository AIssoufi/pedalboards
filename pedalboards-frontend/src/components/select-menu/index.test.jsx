// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';
import { useState } from 'react';

// Components
import SelectMenu from '.';

const FIELD_OPTIONS = [
  {
    value: 'name', label: 'Name', hint: 'e.g. AutoFilter', triggerLabel: 'name'
  },
  {
    value: 'brand', label: 'Brand', hint: 'e.g. Guitarix', triggerLabel: 'brand'
  },
  {
    value: 'categories', label: 'Category', hint: 'e.g. Reverb', triggerLabel: 'category'
  }
];
const FIELD_PROPS = {
  options: FIELD_OPTIONS, title: 'Search in', label: 'Search in', triggerPrefix: 'in', name: 'label'
};

/**
 * Renders a menu that keeps the picked value, as a page does, beside a button outside it.
 *
 * @param {Object} [params]
 * @param {Object} [params.props] - Props of the menu, besides `value` and `onChange`.
 * @param {string} [params.initialValue] - Selected value at first. @default 'name'
 * @returns {{ onChange: import('vitest').Mock }} The spy of the picks.
 */
const renderMenu = ({ props = FIELD_PROPS, initialValue = 'name' } = {}) => {
  const onChange = vi.fn();
  const KeptMenu = () => {
    const [value, setValue] = useState(initialValue);
    const handleChange = (nextValue) => {
      onChange(nextValue);
      setValue(nextValue);
    };
    return (
      <form aria-label="Search">
        <SelectMenu {...props} value={value} onChange={handleChange} />
        <button type="button">Outside</button>
      </form>
    );
  };
  render(<KeptMenu />);
  return { onChange };
};

const getTrigger = () => screen.getByRole('button', { name: /^Search in/ });
const queryList = () => screen.queryByRole('listbox');
const getOption = name => screen.getByRole('option', { name: new RegExp(`^${name}`) });
const press = ({ key, target = document.activeElement }) => fireEvent.keyDown(target, { key });

describe('trigger', () => {
  it('shows the selected option after its prefix, and names it for screen readers', () => {
    renderMenu();

    const trigger = screen.getByRole('button', { name: 'Search in name' });
    expect(trigger.textContent).toBe('inname');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('type')).toBe('button');
    expect(queryList()).toBeNull();
  });

  it('reads a visible label before the selected option', () => {
    render(
      <>
        <span id="sort-label">Sort by</span>
        <SelectMenu options={[{ value: 'label', label: 'Name, A to Z' }]} labelledBy="sort-label" />
      </>
    );

    expect(screen.getByRole('button', { name: 'Sort by Name, A to Z' })).toBeDefined();
  });

  it('holds the selected value in a hidden field of its form', () => {
    renderMenu({ initialValue: 'brand' });

    expect(new FormData(screen.getByRole('form')).get('label')).toBe('brand');
  });

  it('shows the first option when no option has the value', () => {
    renderMenu({ initialValue: 'label' });

    expect(getTrigger().textContent).toBe('inname');
    expect(new FormData(screen.getByRole('form')).get('label')).toBe('name');
  });

  it('renders nothing without a usable option', () => {
    const { container } = render(<SelectMenu options={[null, { value: 1, label: 'One' }, { value: 'a', label: ' ' }]} />);

    expect(container.innerHTML).toBe('');
  });

  it('renders without props', () => {
    const { container } = render(<SelectMenu />);

    expect(container.innerHTML).toBe('');
  });
});

describe('menu', () => {
  it('opens on a click with its title, each option with its hint, the selected one checked', () => {
    renderMenu({ initialValue: 'brand' });

    fireEvent.click(getTrigger());

    const list = screen.getByRole('listbox', { name: 'Search in' });
    expect(getTrigger().getAttribute('aria-expanded')).toBe('true');
    expect(getTrigger().getAttribute('aria-controls')).toBe(list.id);
    expect(within(list).getAllByRole('option').map(option => option.textContent))
      .toEqual(['Namee.g. AutoFilter', 'Brande.g. Guitarix', 'Categorye.g. Reverb']);
    expect(getOption('Brand').getAttribute('aria-selected')).toBe('true');
    expect(getOption('Name').getAttribute('aria-selected')).toBe('false');
    expect(getOption('Brand').querySelector('.select-menu-check')).not.toBeNull();
    expect(getOption('Name').querySelector('.select-menu-check')).toBeNull();
  });

  it('gives the focus to the selected option, the only one in the Tab order', () => {
    renderMenu({ initialValue: 'brand' });

    fireEvent.click(getTrigger());

    expect(document.activeElement).toBe(getOption('Brand'));
    expect(screen.getAllByRole('option').map(option => option.tabIndex)).toEqual([-1, 0, -1]);
  });

  it('closes on a second click of the trigger', () => {
    renderMenu();

    fireEvent.click(getTrigger());
    fireEvent.click(getTrigger());

    expect(queryList()).toBeNull();
  });

  it('picks a clicked option, closes and gives the focus back to the trigger', () => {
    const { onChange } = renderMenu();
    fireEvent.click(getTrigger());

    fireEvent.click(getOption('Category'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('categories');
    expect(queryList()).toBeNull();
    expect(document.activeElement).toBe(getTrigger());
    expect(getTrigger().textContent).toBe('incategory');
  });

  it('closes without a change when the selected option is picked again', () => {
    const { onChange } = renderMenu();
    fireEvent.click(getTrigger());

    fireEvent.click(getOption('Name'));

    expect(onChange).not.toHaveBeenCalled();
    expect(queryList()).toBeNull();
  });

  it('closes on a press outside, and leaves the focus to it', () => {
    renderMenu();
    fireEvent.click(getTrigger());

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));

    expect(queryList()).toBeNull();
  });

  it('stays open on a press inside', () => {
    renderMenu();
    fireEvent.click(getTrigger());

    fireEvent.pointerDown(screen.getByText('Search in', { selector: 'p' }));

    expect(queryList()).not.toBeNull();
  });
});

describe('keyboard', () => {
  it.each(['ArrowDown', 'ArrowUp'])('opens from the trigger on %s, focusing the selected option', (key) => {
    renderMenu({ initialValue: 'brand' });

    press({ key, target: getTrigger() });

    expect(queryList()).not.toBeNull();
    expect(document.activeElement).toBe(getOption('Brand'));
  });

  it('leaves the trigger alone on the other keys', () => {
    renderMenu();

    press({ key: 'a', target: getTrigger() });

    expect(queryList()).toBeNull();
  });

  it('moves the focus with the arrows, stopping at the ends, and with Home and End', () => {
    renderMenu();
    fireEvent.click(getTrigger());

    press({ key: 'ArrowUp' });
    expect(document.activeElement).toBe(getOption('Name'));

    press({ key: 'ArrowDown' });
    expect(document.activeElement).toBe(getOption('Brand'));

    press({ key: 'End' });
    expect(document.activeElement).toBe(getOption('Category'));

    press({ key: 'ArrowDown' });
    expect(document.activeElement).toBe(getOption('Category'));

    press({ key: 'Home' });
    expect(document.activeElement).toBe(getOption('Name'));
  });

  it('picks the focused option with Enter, which clicks it', () => {
    const { onChange } = renderMenu();
    fireEvent.click(getTrigger());
    press({ key: 'ArrowDown' });

    fireEvent.click(document.activeElement);

    expect(onChange).toHaveBeenCalledExactlyOnceWith('brand');
    expect(document.activeElement).toBe(getTrigger());
  });

  it('closes on Escape, gives the focus back to the trigger and keeps the selection', () => {
    const { onChange } = renderMenu();
    fireEvent.click(getTrigger());
    press({ key: 'ArrowDown' });

    press({ key: 'Escape' });

    expect(queryList()).toBeNull();
    expect(document.activeElement).toBe(getTrigger());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps its Escape from the listeners of the document, such as the menu of the header', () => {
    const documentListener = vi.fn();
    document.addEventListener('keydown', documentListener);
    renderMenu();
    fireEvent.click(getTrigger());

    press({ key: 'Escape' });

    expect(documentListener).not.toHaveBeenCalled();
    document.removeEventListener('keydown', documentListener);
  });

  it('closes on Tab, from the trigger, so that the focus moves on from it', () => {
    renderMenu();
    fireEvent.click(getTrigger());

    press({ key: 'Tab' });

    expect(queryList()).toBeNull();
    expect(document.activeElement).toBe(getTrigger());
  });

  it('ignores the other keys of the menu', () => {
    renderMenu();
    fireEvent.click(getTrigger());

    press({ key: 'x' });

    expect(document.activeElement).toBe(getOption('Name'));
    expect(queryList()).not.toBeNull();
  });
});
