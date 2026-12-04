// Dependencies
import { act, renderHook } from '@testing-library/react';

// Hooks
import useSelectMenu from '.';

const OPTIONS = [
  { value: 'label', label: 'Name, A to Z' },
  { value: 'label-desc', label: 'Name, Z to A' },
  { value: 'brand', label: 'Brand' }
];

/**
 * Builds a keydown event of the menu, with spies on what the handler may stop.
 *
 * @param {string} key - Key pressed.
 * @returns {{ key: string, preventDefault: import('vitest').Mock, stopPropagation: import('vitest').Mock }} The event.
 */
const keyEvent = key => ({ key, preventDefault: vi.fn(), stopPropagation: vi.fn() });

/**
 * Renders the hook with a trigger in the page, as the menu attaches it.
 *
 * @param {Object} [params]
 * @param {string} [params.value] - Selected value. @default 'label'
 * @returns {{ result: { current: ReturnType<typeof useSelectMenu> }, onChange: import('vitest').Mock, trigger: HTMLButtonElement }}
 *   The hook, the spy of the picks and the trigger.
 */
const renderSelectMenu = ({ value = 'label' } = {}) => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useSelectMenu({ options: OPTIONS, value, onChange }));
  const trigger = document.createElement('button');
  document.body.append(trigger);
  result.current.triggerRef.current = trigger;
  return { result, onChange, trigger };
};

afterEach(() => {
  document.body.innerHTML = '';
});

it('starts closed, on the selected option', () => {
  const { result } = renderSelectMenu({ value: 'brand' });

  expect(result.current.isOpen).toBe(false);
  expect(result.current.selectedIndex).toBe(2);
});

it('opens on the selected option, and closes with toggle', () => {
  const { result } = renderSelectMenu({ value: 'label-desc' });

  act(() => result.current.toggle());
  expect(result.current.isOpen).toBe(true);
  expect(result.current.activeIndex).toBe(1);

  act(() => result.current.toggle());
  expect(result.current.isOpen).toBe(false);
});

it('picks another option: calls onChange, closes and focuses the trigger', () => {
  const { result, onChange, trigger } = renderSelectMenu();
  act(() => result.current.toggle());

  act(() => result.current.pick(2));

  expect(onChange).toHaveBeenCalledExactlyOnceWith('brand');
  expect(result.current.isOpen).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

it.each([
  ['the selected option', 0],
  ['an index past the options', 7]
])('closes without onChange on %s', (description, index) => {
  const { result, onChange } = renderSelectMenu();
  act(() => result.current.toggle());

  act(() => result.current.pick(index));

  expect(onChange).not.toHaveBeenCalled();
  expect(result.current.isOpen).toBe(false);
});

it('opens from the trigger on the arrows only, keeping the page from scrolling', () => {
  const { result } = renderSelectMenu();
  const letter = keyEvent('a');
  const arrow = keyEvent('ArrowDown');

  act(() => result.current.handleTriggerKeyDown(letter));
  expect(result.current.isOpen).toBe(false);
  expect(letter.preventDefault).not.toHaveBeenCalled();

  act(() => result.current.handleTriggerKeyDown(arrow));
  expect(result.current.isOpen).toBe(true);
  expect(arrow.preventDefault).toHaveBeenCalled();
});

it('moves the active option with the keys of the list', () => {
  const { result } = renderSelectMenu();
  act(() => result.current.toggle());

  act(() => result.current.handleListKeyDown(keyEvent('End')));
  expect(result.current.activeIndex).toBe(2);

  act(() => result.current.handleListKeyDown(keyEvent('ArrowUp')));
  expect(result.current.activeIndex).toBe(1);
});

it('closes on Escape, stopping the event, and on Tab, letting it move the focus', () => {
  const { result, trigger } = renderSelectMenu();
  const escape = keyEvent('Escape');
  const tab = keyEvent('Tab');
  act(() => result.current.toggle());

  act(() => result.current.handleListKeyDown(escape));
  expect(result.current.isOpen).toBe(false);
  expect(escape.stopPropagation).toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);

  act(() => result.current.toggle());
  act(() => result.current.handleListKeyDown(tab));
  expect(result.current.isOpen).toBe(false);
  expect(tab.preventDefault).not.toHaveBeenCalled();
});

it('closes on a press outside its root, and stops listening once closed', () => {
  const { result } = renderSelectMenu();
  const root = document.createElement('div');
  const inside = document.createElement('span');
  root.append(inside);
  document.body.append(root);
  result.current.rootRef.current = root;
  const removeListener = vi.spyOn(document, 'removeEventListener');
  act(() => result.current.toggle());

  act(() => {
    inside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  });
  expect(result.current.isOpen).toBe(true);

  act(() => {
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  });
  expect(result.current.isOpen).toBe(false);
  expect(removeListener).toHaveBeenCalledWith('pointerdown', expect.any(Function));
});
